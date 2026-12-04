import { CONFIG } from '../config';
import { aMensaje, autorizarCanal, ErrorApi, type Sesion } from './api';
import type { EstadoReporte, Mensaje } from '../tipos';

// Chat en vivo: WebSocket con el protocolo de Pusher hacia el servidor de SINAGUA (/ws/).
// Se conecta, entra al canal privado del reporte (con permiso de la API) y avisa cada mensaje.
// Si se corta la conexión, vuelve a intentar sola.

type Avisos = {
  mensaje: (m: Mensaje) => void;
  estado?: (e: { estado: EstadoReporte; respondidoPor: string | null }) => void;
  conexion?: (conectado: boolean) => void;
  // El servidor ya no reconoce la sesión (venció o se cerró): hay que volver a entrar.
  sesionVencida?: () => void;
};

function urlSocket(sesion: Sesion): string {
  const base = CONFIG.API_URL.replace(/\/api\/v1\/?$/, '').replace(/^http/, 'ws');
  return `${base}${sesion.tiempoReal.path}/app/${sesion.tiempoReal.key}?protocol=7&client=js&version=8.4.0&flash=false`;
}

// Aviso del servidor para quien no tiene abierto ese chat (mensaje o reporte nuevo).
export type AvisoEnVivo = {
  clase: 'mensaje' | 'reporte';
  reporteId: string;
  tipo: string;
  familia: string | null;
  nombre: string | null;
  texto: string;
};

// Escucha un reporte; devuelve la función para dejar de escuchar.
export function escucharReporte(sesion: Sesion, reporteId: string, avisos: Avisos): () => void {
  return escucharCanal(sesion, `private-reporte.${reporteId}`, (evento, datos) => {
    if (evento === 'mensaje') avisos.mensaje(aMensaje(datos));
    else if (evento === 'estado') avisos.estado?.({ estado: datos.estado, respondidoPor: datos.respondido_por ?? null });
  }, avisos);
}

// Avisos de la familia (mensajes del comité) o del personal de la comunidad (reportes y mensajes
// de las familias), estén en la pantalla que estén.
export function escucharAvisos(
  sesion: Sesion,
  alLlegar: (a: AvisoEnVivo) => void,
  extras: Pick<Avisos, 'conexion' | 'sesionVencida'> = {},
): () => void {
  const canal = sesion.tipo === 'familia' ? `private-familia.${sesion.familia.id}` : `private-personal.${sesion.comunidadId}`;
  return escucharCanal(sesion, canal, (evento, d) => {
    if (evento !== 'aviso' || !d?.reporte_id) return;
    alLlegar({
      clase: d.clase === 'reporte' ? 'reporte' : 'mensaje',
      reporteId: String(d.reporte_id),
      tipo: String(d.tipo ?? ''),
      familia: d.familia ?? null,
      nombre: d.nombre ?? null,
      texto: String(d.texto ?? ''),
    });
  }, extras);
}

function escucharCanal(
  sesion: Sesion,
  canal: string,
  alEvento: (evento: string, datos: any) => void,
  extras: Pick<Avisos, 'conexion' | 'sesionVencida'>,
): () => void {
  if (!sesion.tiempoReal.activo) return () => undefined;
  const avisos = extras;

  let socket: WebSocket | null = null;
  let cerrado = false;
  let intentos = 0;
  let reintento: ReturnType<typeof setTimeout> | null = null;

  const conectar = () => {
    if (cerrado) return;
    socket = new WebSocket(urlSocket(sesion));

    socket.onmessage = async (e) => {
      let msg: { event: string; channel?: string; data?: unknown };
      try {
        msg = JSON.parse(String(e.data));
      } catch {
        return;
      }
      let datos: any;
      try {
        datos = typeof msg.data === 'string' ? JSON.parse(msg.data) : msg.data;
      } catch {
        return;
      }

      if (msg.event === 'pusher:connection_established') {
        try {
          const auth = await autorizarCanal(sesion.token, datos.socket_id, canal);
          socket?.send(JSON.stringify({ event: 'pusher:subscribe', data: { channel: canal, auth } }));
        } catch (e) {
          if (e instanceof ErrorApi && e.status === 401) {
            // Con la sesión vencida no sirve reintentar cada 30 segundos: se avisa una vez.
            cerrado = true;
            socket?.close();
            avisos.sesionVencida?.();
            return;
          }
          socket?.close();
        }
      } else if (msg.event === 'pusher_internal:subscription_succeeded') {
        intentos = 0;
        avisos.conexion?.(true);
      } else if (msg.event === 'pusher:ping') {
        socket?.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
      } else if (msg.channel === canal) {
        alEvento(msg.event, datos);
      }
    };

    socket.onclose = () => {
      avisos.conexion?.(false);
      if (cerrado) return;
      intentos += 1;
      reintento = setTimeout(conectar, Math.min(30000, 1000 * 2 ** Math.min(intentos, 5)));
    };
    socket.onerror = () => socket?.close();
  };

  conectar();

  return () => {
    cerrado = true;
    if (reintento) clearTimeout(reintento);
    socket?.close();
  };
}

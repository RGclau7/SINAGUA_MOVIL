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

// Escucha un reporte; devuelve la función para dejar de escuchar.
export function escucharReporte(sesion: Sesion, reporteId: string, avisos: Avisos): () => void {
  if (!sesion.tiempoReal.activo) return () => undefined;

  const canal = `private-reporte.${reporteId}`;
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
      } else if (msg.channel === canal && msg.event === 'mensaje') {
        avisos.mensaje(aMensaje(datos));
      } else if (msg.channel === canal && msg.event === 'estado') {
        avisos.estado?.({ estado: datos.estado, respondidoPor: datos.respondido_por ?? null });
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

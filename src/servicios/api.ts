import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { CONFIG } from '../config';
import { fechaDeISO } from '../formato';
import type { Cuenta, EstadoReporte, Familia, Finanzas, Mensaje, Recibo, Reporte, TipoReporte, Usuario } from '../tipos';

// Cómo conectarse al chat en vivo (lo dice el servidor al entrar).
export type TiempoReal = { activo: boolean; key: string; path: string };

// Quien entró: una familia o alguien del comité (administrador o cobrador).
export type Sesion = {
  token: string;
  tiempoReal: TiempoReal;
  // Falta aceptar el aviso de privacidad (primera vez, o si el texto cambió).
  avisoPendiente: boolean;
  comunidadId: string;
} & (
  | { tipo: 'familia'; familia: Familia }
  | { tipo: 'personal'; usuario: Usuario }
);

export class ErrorApi extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public detalles?: Record<string, unknown>,
  ) {
    super(message);
  }
}

type Opciones = { metodo?: string; token?: string; cuerpo?: unknown; completo?: boolean };

async function pedir<T>(ruta: string, opciones: Opciones = {}): Promise<T> {
  const esFormulario = typeof FormData !== 'undefined' && opciones.cuerpo instanceof FormData;
  let respuesta: Response;
  // Sin límite, una petición colgada dejaba la pantalla cargando para siempre.
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), esFormulario ? 120_000 : 90_000);
  try {
    respuesta = await fetch(`${CONFIG.API_URL}${ruta}`, {
      signal: control.signal,
      method: opciones.metodo ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(opciones.cuerpo !== undefined && !esFormulario ? { 'Content-Type': 'application/json' } : {}),
        ...(opciones.token ? { Authorization: `Bearer ${opciones.token}` } : {}),
      },
      body:
        opciones.cuerpo === undefined
          ? undefined
          : esFormulario
            ? (opciones.cuerpo as FormData)
            : JSON.stringify(opciones.cuerpo),
    });
  } catch (e) {
    const tardo = control.signal.aborted;
    const envio = (opciones.metodo ?? 'GET') !== 'GET';
    throw new ErrorApi(
      (tardo ? 'El servidor tardó demasiado en contestar.' : 'No hay conexión con el servidor. Revisa tu internet.') +
        (envio ? ' Puede que sí se haya guardado: revisa antes de mandarlo otra vez.' : ''),
      0,
      tardo ? 'timeout' : 'sin_conexion',
      { detalle: e instanceof Error ? e.message : String(e) },
    );
  } finally {
    clearTimeout(reloj);
  }

  const json = await respuesta.json().catch(() => null);
  return leerRespuesta<T>(respuesta.status, json, opciones.completo);
}

// Convierte la respuesta del servidor en datos o en un ErrorApi con un mensaje para la persona.
function leerRespuesta<T>(status: number, json: any, completo?: boolean): T {
  if (status < 200 || status >= 300) {
    const error = json?.error;
    let mensaje: string = error?.message ?? `Algo salió mal en el servidor (${status}). Inténtalo de nuevo.`;
    if (status === 429) mensaje = 'Demasiados intentos. Espera un momento y vuelve a intentarlo.';
    if (status === 413) mensaje = 'La foto pesa demasiado. Elige otra o tómala de nuevo.';
    // Error de validación: se muestra el primer motivo.
    const detalles = error?.details;
    if (status === 422 && detalles && typeof detalles === 'object') {
      const primero = Object.values(detalles)[0];
      if (Array.isArray(primero) && typeof primero[0] === 'string') mensaje = primero[0];
    }
    throw new ErrorApi(mensaje, status, error?.code, detalles && typeof detalles === 'object' ? detalles : undefined);
  }
  return (completo ? json : json?.data) as T;
}

type Archivo = { uri: string; nombre: string; tipo: string };

/**
 * POST multipart con un archivo (foto). En el teléfono lo sube el sistema (expo-file-system):
 * el FormData con {uri} de React Native fallaba en Android y la foto ni llegaba al servidor.
 */
async function subirArchivo<T>(ruta: string, campo: string, archivo: Archivo, parametros: Record<string, string>, token?: string): Promise<T> {
  if (Platform.OS === 'web') {
    const formulario = new FormData();
    Object.entries(parametros).forEach(([k, v]) => formulario.append(k, v));
    formulario.append(campo, await (await fetch(archivo.uri)).blob(), archivo.nombre);
    return pedir<T>(ruta, { metodo: 'POST', token, cuerpo: formulario });
  }
  let r: FileSystem.FileSystemUploadResult;
  try {
    r = await FileSystem.uploadAsync(`${CONFIG.API_URL}${ruta}`, archivo.uri, {
      httpMethod: 'POST',
      uploadType: FileSystem.FileSystemUploadType.MULTIPART,
      fieldName: campo,
      mimeType: archivo.tipo,
      parameters: parametros,
      headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
  } catch (e) {
    throw new ErrorApi(
      'No se pudo subir la foto: no hay conexión con el servidor. Puede que sí se haya guardado: revisa antes de mandarlo otra vez.',
      0,
      'sin_conexion',
      { detalle: e instanceof Error ? e.message : String(e) },
    );
  }
  let json: any = null;
  try {
    json = JSON.parse(r.body);
  } catch {
    json = null;
  }
  return leerRespuesta<T>(r.status, json);
}

const pesos = (centavos: number | null | undefined) => (centavos ?? 0) / 100;

// ---------- Lo que manda el servidor ----------

type FamiliaS = {
  id: string;
  name: string;
  email: string | null;
  titular: string | null;
  address: string | null;
  community: { id: string; name: string };
};
type UsuarioS = { id: string; name: string; email: string; rol: Usuario['rol']; community: { id: string; name: string } };
type QuienS = ({ tipo: 'familia'; familia: FamiliaS } | { tipo: 'personal'; usuario: UsuarioS }) & {
  tiempo_real?: TiempoReal;
  legal_pendiente?: string[];
};
type ConceptoS = { concepto: string; amount_cents: number };
type ReciboS = { id: string; folio: string; total_cents: number; paid_at: string | null; cobrador: string | null; conceptos: ConceptoS[] };
type ReporteS = {
  id: string;
  tipo: TipoReporte;
  descripcion: string;
  ubicacion: string;
  latitud: number | string | null;
  longitud: number | string | null;
  tiene_foto: boolean;
  estado: EstadoReporte;
  respuesta: string | null;
  respondido_por: string | null;
  respondido_at: string | null;
  created_at: string;
  familia?: string;
  domicilio?: string | null;
  ultimo_mensaje?: { autor: Mensaje['autor']; texto: string; created_at: string } | null;
  no_leidos?: number;
};
type MensajeS = {
  id: string;
  reporte_id: string;
  autor: Mensaje['autor'];
  user_id: string | null;
  nombre: string | null;
  texto: string;
  created_at: string;
};

const aFamilia = (f: FamiliaS): Familia => ({
  id: f.id,
  nombre: f.name,
  titular: f.titular ?? f.name,
  correo: f.email ?? '',
  comunidad: f.community.name,
  direccion: f.address ?? '',
});

const aUsuario = (u: UsuarioS): Usuario => ({
  id: u.id,
  nombre: u.name,
  correo: u.email,
  rol: u.rol,
  comunidad: u.community.name,
});

const aSesion = (token: string, q: QuienS): Sesion => {
  const tiempoReal = q.tiempo_real ?? { activo: false, key: '', path: '/ws' };
  const avisoPendiente = (q.legal_pendiente ?? []).includes('aviso_privacidad');
  return q.tipo === 'familia'
    ? { token, tiempoReal, avisoPendiente, comunidadId: q.familia.community.id, tipo: 'familia', familia: aFamilia(q.familia) }
    : { token, tiempoReal, avisoPendiente, comunidadId: q.usuario.community.id, tipo: 'personal', usuario: aUsuario(q.usuario) };
};

const aConcepto = (c: ConceptoS) => ({ concepto: c.concepto, monto: pesos(c.amount_cents) });

const aRecibo = (r: ReciboS): Recibo => ({
  id: r.id,
  folio: r.folio,
  total: pesos(r.total_cents),
  fecha: r.paid_at ? fechaDeISO(r.paid_at) : '',
  cobrador: r.cobrador,
  conceptos: r.conceptos.map(aConcepto),
});

const numero = (v: number | string | null) => (v === null || v === '' ? null : Number(v));

const aReporte = (r: ReporteS): Reporte => ({
  id: r.id,
  tipo: r.tipo,
  descripcion: r.descripcion,
  ubicacion: r.ubicacion,
  latitud: numero(r.latitud),
  longitud: numero(r.longitud),
  tieneFoto: r.tiene_foto,
  estado: r.estado,
  respuesta: r.respuesta,
  respondidoPor: r.respondido_por,
  respondidoEl: r.respondido_at,
  fecha: r.created_at,
  familia: r.familia,
  domicilio: r.domicilio,
  ultimoMensaje: r.ultimo_mensaje ? { autor: r.ultimo_mensaje.autor, texto: r.ultimo_mensaje.texto, fecha: r.ultimo_mensaje.created_at } : null,
  noLeidos: r.no_leidos ?? 0,
});

export const aMensaje = (m: MensajeS): Mensaje => ({
  id: m.id,
  reporteId: m.reporte_id,
  autor: m.autor,
  userId: m.user_id,
  nombre: m.nombre,
  texto: m.texto,
  fecha: m.created_at,
});

// ---------- Entrar y salir ----------

export function pinValido(pin: string): boolean {
  return new RegExp(`^\\d{${CONFIG.LONGITUD_PIN}}$`).test(pin);
}

export function correoValido(correo: string): boolean {
  return /^\S+@\S+\.\S+$/.test(correo.trim());
}

// Entrada con correo y PIN: el servidor sabe si es una familia, un cobrador o un administrador.
// Tras 5 PIN incorrectos seguidos con el mismo correo, el servidor bloquea la entrada un rato
// (responde 423 con retry_after_seconds); ver segundosDeBloqueo.
export async function entrar(correo: string, pin: string): Promise<Sesion> {
  if (!correoValido(correo)) throw new ErrorApi('Escribe tu correo completo.', 422);
  if (!pinValido(pin)) throw new ErrorApi(`El PIN tiene ${CONFIG.LONGITUD_PIN} números.`, 422);
  const datos = await pedir<QuienS & { token: string }>('/app/entrar', {
    metodo: 'POST',
    cuerpo: { email: correo.trim().toLowerCase(), pin },
  });
  return aSesion(datos.token, datos);
}

// Si el error es del bloqueo por intentos, cuántos segundos faltan para poder intentar (si no, null).
export function segundosDeBloqueo(e: unknown): number | null {
  if (!(e instanceof ErrorApi) || e.code !== 'app_login_locked') return null;
  const s = Number(e.detalles?.retry_after_seconds);
  return Number.isFinite(s) && s > 0 ? s : 15 * 60;
}

// El cobrador o administrador pide su PIN de la app a su correo.
export async function pedirPinPersonal(correo: string): Promise<string> {
  const datos = await pedir<{ message: string }>('/app/pedir-pin', { metodo: 'POST', cuerpo: { email: correo.trim() } });
  return datos.message;
}

// ¿El servidor dice que esta cuenta del personal todavía no está activada?
export const cuentaSinActivar = (e: unknown) => e instanceof ErrorApi && e.code === 'account_not_activated';

export type DatosActivacion = {
  correo: string;
  pin: string;
  contrasena: string;
  confirmacion: string;
  foto: { uri: string; tipo: string; nombre: string };
};

// Primer acceso del cobrador o administrador: con el PIN del correo «activa tu cuenta» pone su
// contraseña y su foto. Al terminar, el servidor le manda por correo su PIN de la app.
export async function activarCuenta(datos: DatosActivacion): Promise<void> {
  await subirArchivo(
    '/activation',
    'photo',
    datos.foto,
    {
      email: datos.correo.trim().toLowerCase(),
      pin: datos.pin,
      password: datos.contrasena,
      password_confirmation: datos.confirmacion,
    },
  );
}

// Recupera la sesión guardada en el teléfono (null si ya no sirve).
export async function retomarSesion(token: string): Promise<Sesion | null> {
  try {
    return aSesion(token, await pedir<QuienS>('/app/yo', { token }));
  } catch (e) {
    if (e instanceof ErrorApi && (e.status === 401 || e.status === 403)) return null;
    throw e;
  }
}

// ---------- Aviso de privacidad ----------

// Las páginas de los avisos viven en el mismo servidor que la API (sin /api/v1).
const RAIZ_SERVIDOR = CONFIG.API_URL.replace(/\/api\/v1\/?$/, '');

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Aviso de la comunidad (responsable: su comité) o, sin comunidad, el de SINAGUA.
export function urlAviso(comunidadId?: string): string {
  return comunidadId && UUID.test(comunidadId)
    ? `${RAIZ_SERVIDOR}/privacidad/comunidad/${comunidadId}`
    : `${RAIZ_SERVIDOR}/privacidad`;
}

// Página pública que explica cómo pedir el borrado de la cuenta (Google Play la exige).
export function urlEliminarCuenta(): string {
  return `${RAIZ_SERVIDOR}/eliminar-cuenta`;
}

export async function aceptarAviso(token: string): Promise<void> {
  await pedir('/app/legal/aceptar', { metodo: 'POST', token, cuerpo: { aviso_privacidad: true } });
}

// Este teléfono quiere notificaciones: el servidor guarda su token de Expo Push con la sesión.
export async function registrarTelefono(token: string, pushToken: string): Promise<void> {
  await pedir('/app/push-token', { metodo: 'POST', token, cuerpo: { token: pushToken } });
}

export async function salir(token: string): Promise<void> {
  await pedir('/app/salir', { metodo: 'POST', token }).catch(() => undefined);
}

// ---------- Familia ----------

export async function obtenerCuenta(token: string): Promise<Cuenta> {
  const c = await pedir<{
    estado: Cuenta['estado'];
    total_cents: number;
    fecha_limite: string | null;
    referencia: string;
    conceptos: ConceptoS[];
    recibos: ReciboS[];
  }>('/app/cuenta', { token });
  return {
    estado: c.estado,
    total: pesos(c.total_cents),
    fechaLimite: c.fecha_limite,
    referencia: c.referencia,
    conceptos: c.conceptos.map(aConcepto),
    recibos: c.recibos.map(aRecibo),
  };
}

export async function obtenerRecibos(token: string): Promise<Recibo[]> {
  return (await pedir<ReciboS[]>('/app/recibos', { token })).map(aRecibo);
}

// Saldo, resumen del mes y últimos gastos de la comunidad.
export async function obtenerFinanzas(token: string): Promise<Finanzas> {
  const f = await pedir<{
    saldo_cents: number;
    mes: string;
    ingresado_cents: number;
    gastado_cents: number;
    gastos: { id: string; concepto: string; amount_cents: number; fecha: string }[];
  }>('/app/finanzas', { token });
  return {
    saldoDisponible: pesos(f.saldo_cents),
    mes: f.mes,
    totalIngresado: pesos(f.ingresado_cents),
    totalGastado: pesos(f.gastado_cents),
    gastos: f.gastos.map((g) => ({ id: g.id, concepto: g.concepto, monto: pesos(g.amount_cents), fecha: g.fecha })),
  };
}

export async function obtenerMisReportes(token: string): Promise<Reporte[]> {
  return (await pedir<ReporteS[]>('/app/reportes', { token })).map(aReporte);
}

export type NuevoReporte = {
  tipo: TipoReporte;
  descripcion: string;
  ubicacion: string;
  latitud?: number;
  longitud?: number;
  foto?: { uri: string; tipo?: string | null; nombre?: string | null };
};

// Envía una queja, falla o sugerencia; al comité le llega un aviso.
// fotoGuardada false: el reporte sí llegó al comité, pero la foto no se pudo guardar en el servidor.
export async function enviarReporte(token: string, datos: NuevoReporte): Promise<{ reporte: Reporte; fotoGuardada: boolean }> {
  const campos: Record<string, string> = {
    tipo: datos.tipo,
    descripcion: datos.descripcion,
    ubicacion: datos.ubicacion,
  };
  if (datos.latitud != null && datos.longitud != null) {
    campos.latitud = String(datos.latitud);
    campos.longitud = String(datos.longitud);
  }
  let r: ReporteS & { foto_guardada?: boolean };
  if (datos.foto) {
    const tipo = datos.foto.tipo ?? 'image/jpeg';
    const nombre = datos.foto.nombre ?? `foto.${tipo.split('/')[1] ?? 'jpg'}`;
    r = await subirArchivo('/app/reportes', 'foto', { uri: datos.foto.uri, nombre, tipo }, campos, token);
  } else {
    r = await pedir('/app/reportes', { metodo: 'POST', token, cuerpo: campos });
  }
  return { reporte: aReporte(r), fotoGuardada: r.foto_guardada !== false };
}

// ---------- Cobrador y administrador ----------

export type Bandeja = { reportes: Reporte[]; sinAtender: number };

export async function obtenerBandeja(token: string, filtro: 'pendientes' | 'resueltos'): Promise<Bandeja> {
  const r = await pedir<{ data: ReporteS[]; meta: { sin_atender: number } }>(`/app/personal/reportes?estado=${filtro}`, {
    token,
    completo: true,
  });
  return { reportes: r.data.map(aReporte), sinAtender: r.meta.sin_atender };
}

export async function responderReporte(token: string, id: string, estado: EstadoReporte, respuesta: string): Promise<Reporte> {
  return aReporte(
    await pedir<ReporteS>(`/app/personal/reportes/${id}/responder`, {
      metodo: 'POST',
      token,
      cuerpo: { estado, respuesta: respuesta.trim() || null },
    }),
  );
}

// Dirección de la foto de un reporte (se pide con el token en el encabezado).
export function urlFoto(sesion: Sesion, id: string): string {
  return `${CONFIG.API_URL}${rutaReporte(sesion, id)}/foto`;
}

// ---------- Chat de cada reporte ----------

const rutaReporte = (sesion: Sesion, id: string) =>
  sesion.tipo === 'personal' ? `/app/personal/reportes/${id}` : `/app/reportes/${id}`;

export async function obtenerMensajes(sesion: Sesion, id: string): Promise<Mensaje[]> {
  return (await pedir<MensajeS[]>(`${rutaReporte(sesion, id)}/mensajes`, { token: sesion.token })).map(aMensaje);
}

export async function enviarMensaje(sesion: Sesion, id: string, texto: string): Promise<Mensaje> {
  return aMensaje(
    await pedir<MensajeS>(`${rutaReporte(sesion, id)}/mensajes`, { metodo: 'POST', token: sesion.token, cuerpo: { texto } }),
  );
}

// Firma para entrar al canal en vivo de un reporte.
export async function autorizarCanal(token: string, socketId: string, canal: string): Promise<string> {
  const r = await pedir<{ auth: string }>('/app/tiempo-real/auth', {
    metodo: 'POST',
    token,
    cuerpo: { socket_id: socketId, channel_name: canal },
    completo: true,
  });
  return r.auth;
}

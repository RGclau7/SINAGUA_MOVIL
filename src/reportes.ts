import type Ionicons from '@expo/vector-icons/Ionicons';
import { colores } from './tema';
import type { EstadoReporte, TipoReporte } from './tipos';

export const TIPOS_REPORTE: { valor: TipoReporte; texto: string; icono: keyof typeof Ionicons.glyphMap }[] = [
  { valor: 'fuga', texto: 'Fuga de agua', icono: 'water-outline' },
  { valor: 'presion', texto: 'Falta de presión', icono: 'speedometer-outline' },
  { valor: 'atencion', texto: 'Mala atención', icono: 'sad-outline' },
  { valor: 'sugerencia', texto: 'Sugerencia', icono: 'bulb-outline' },
  { valor: 'otro', texto: 'Otra cosa', icono: 'ellipsis-horizontal-circle-outline' },
];

export const textoTipo = (t: TipoReporte) => TIPOS_REPORTE.find((x) => x.valor === t)?.texto ?? t;
export const iconoTipo = (t: TipoReporte) => TIPOS_REPORTE.find((x) => x.valor === t)?.icono ?? 'chatbubble-outline';

export const ESTADOS_REPORTE: Record<EstadoReporte, { texto: string; color: string; fondo: string }> = {
  recibido: { texto: 'Recibido', color: colores.primario, fondo: colores.primarioSuave },
  en_revision: { texto: 'En proceso', color: colores.amarillo, fondo: colores.amarilloSuave },
  resuelto: { texto: 'Resuelto', color: colores.verde, fondo: colores.verdeSuave },
};

// Estado con quién lo atiende: «En proceso · José», «Resuelto · Ana», o «Nadie lo atiende aún» para el personal.
export function textoEstado(r: { estado: EstadoReporte; respondidoPor: string | null }, paraPersonal = false): string {
  const base = ESTADOS_REPORTE[r.estado].texto;
  if (r.estado === 'recibido') return paraPersonal ? 'Nadie lo atiende aún' : base;
  return r.respondidoPor ? `${base} · ${r.respondidoPor}` : base;
}

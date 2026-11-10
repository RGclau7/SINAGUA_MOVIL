// Colores y medidas de SINAGUA: pocos colores, mucho espacio.
import type { EstadoCuenta } from './tipos';

export const colores = {
  primario: '#0B6AA2',
  primarioSuave: '#EEF5FA',
  verde: '#1E7B3C',
  verdeSuave: '#EAF5EE',
  amarillo: '#8A5A00',
  amarilloSuave: '#FDF5E1',
  rojo: '#B42318',
  rojoSuave: '#FDEEEC',
  fondo: '#FFFFFF',
  superficie: '#F6F7F9',
  texto: '#111827',
  textoSuave: '#6B7280',
  linea: '#EEF0F3',
  blanco: '#FFFFFF',
};

export const espacio = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
};

export const radio = {
  sm: 8,
  md: 14,
  lg: 20,
};

export const estiloEstado: Record<EstadoCuenta, { texto: string; color: string; fondo: string }> = {
  al_dia: { texto: 'Al día', color: colores.verde, fondo: colores.verdeSuave },
  pendiente: { texto: 'Pendiente', color: colores.amarillo, fondo: colores.amarilloSuave },
  vencido: { texto: 'Vencido', color: colores.rojo, fondo: colores.rojoSuave },
};

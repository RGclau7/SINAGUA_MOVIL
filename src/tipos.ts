// Datos que usa la app. Los montos van en pesos (el servidor los manda en centavos).

export type Familia = {
  id: string;
  nombre: string;
  titular: string;
  correo: string;
  comunidad: string;
  direccion: string;
};

export type Usuario = {
  id: string;
  nombre: string;
  correo: string;
  rol: 'administrador' | 'cobrador';
  comunidad: string;
};

export type Concepto = { concepto: string; monto: number };

export type Recibo = {
  id: string;
  folio: string;
  total: number;
  fecha: string; // AAAA-MM-DD
  cobrador: string | null;
  conceptos: Concepto[];
};

export type EstadoCuenta = 'al_dia' | 'pendiente' | 'vencido';

export type Cuenta = {
  estado: EstadoCuenta;
  total: number;
  fechaLimite: string | null; // AAAA-MM-DD
  referencia: string;
  conceptos: Concepto[];
  recibos: Recibo[];
};

export type Gasto = {
  id: string;
  fecha: string; // AAAA-MM-DD
  concepto: string;
  monto: number;
};

export type Finanzas = {
  saldoDisponible: number;
  mes: string;
  totalIngresado: number;
  totalGastado: number;
  gastos: Gasto[];
};

export type TipoReporte = 'fuga' | 'presion' | 'atencion' | 'sugerencia' | 'otro';

export type EstadoReporte = 'recibido' | 'en_revision' | 'resuelto';

export type Reporte = {
  id: string;
  tipo: TipoReporte;
  descripcion: string;
  ubicacion: string;
  latitud: number | null;
  longitud: number | null;
  tieneFoto: boolean;
  estado: EstadoReporte;
  respuesta: string | null;
  respondidoPor: string | null;
  respondidoEl: string | null; // ISO
  fecha: string; // ISO
  // Solo los ve el cobrador o el administrador.
  familia?: string;
  domicilio?: string | null;
  ultimoMensaje: { autor: Mensaje['autor']; texto: string; fecha: string } | null;
  // Mensajes del otro lado que esta persona aún no ha visto (para el personal, 1 si el reporte es nuevo).
  noLeidos: number;
};

export type Mensaje = {
  id: string;
  reporteId: string;
  autor: 'familia' | 'personal';
  userId: string | null;
  nombre: string | null;
  texto: string;
  fecha: string; // ISO
};

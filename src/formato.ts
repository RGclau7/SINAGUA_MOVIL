const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

// $1,200.00 MXN
export function dinero(n: number, conMoneda = true): string {
  const [entero, dec] = Math.abs(n).toFixed(2).split('.');
  const conComas = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${n < 0 ? '-' : ''}$${conComas}.${dec}${conMoneda ? ' MXN' : ''}`;
}

function partes(fecha: string) {
  const [a, m, d] = fecha.split('-').map(Number);
  return { a, m, d };
}

// "15 de noviembre"
export function fechaCorta(fecha: string): string {
  const { m, d } = partes(fecha);
  return `${d} de ${MESES[m - 1]}`;
}

// "15 de noviembre de 2026"
export function fechaLarga(fecha: string): string {
  return `${fechaCorta(fecha)} de ${partes(fecha).a}`;
}

// "15/11/2026"
export function fechaNumerica(fecha: string): string {
  const { a, m, d } = partes(fecha);
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${a}`;
}

export function hoyISO(): string {
  const h = new Date();
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
}


// "2026-11-10T09:30:00-06:00" → "2026-11-10" (fecha del teléfono).
export function fechaDeISO(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// "10 de noviembre, 9:30"
export function fechaHora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${fechaCorta(fechaDeISO(iso))}, ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// "Cuota de septiembre 2026 y 1 más"
export function resumenConceptos(conceptos: { concepto: string }[]): string {
  if (conceptos.length === 0) return 'Pago';
  return conceptos.length === 1 ? conceptos[0].concepto : `${conceptos[0].concepto} y ${conceptos.length - 1} más`;
}

// Fecha corta para listas: "9:30" si es de hoy, "Ayer" o "10 nov".
export function fechaLista(iso: string, ahora: Date = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dia = fechaDeISO(iso);
  if (dia === fechaDeISO(ahora.toISOString())) return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  const ayer = new Date(ahora);
  ayer.setDate(ayer.getDate() - 1);
  if (dia === fechaDeISO(ayer.toISOString())) return 'Ayer';
  const { a, m, d: n } = partes(dia);
  return `${n} ${MESES[m - 1].slice(0, 3)}${a !== ahora.getFullYear() ? ` ${a}` : ''}`;
}

// Tamaño de letra del campo de correo: baja con correos largos para que se lean completos dentro del recuadro.
export function letraCorreo(correo: string): number {
  const n = correo.length;
  if (n <= 24) return 16;
  if (n <= 30) return 14;
  return 13;
}

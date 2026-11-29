import type { Recibo } from './tipos';

// El recibo que se abrió para verlo en pantalla (se pasa así para no meter todo el recibo en la ruta).
let actual: Recibo | null = null;

export function abrirRecibo(r: Recibo) {
  actual = r;
}

export function reciboAbierto(): Recibo | null {
  return actual;
}

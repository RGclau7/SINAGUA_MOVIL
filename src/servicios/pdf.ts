import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { dinero, fechaLarga, fechaNumerica } from '../formato';
import type { Cuenta, Familia, Recibo } from '../tipos';

const estiloBase = `
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #0F172A; padding: 32px; }
  .marca { color: #0B6FA4; font-size: 26px; font-weight: 700; margin: 0; }
  .sub { color: #64748B; margin: 4px 0 24px; }
  h2 { font-size: 18px; margin: 0 0 12px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  td { padding: 8px 0; border-bottom: 1px solid #E2E8F0; }
  td.v { text-align: right; font-weight: 600; }
  .total { font-size: 28px; font-weight: 700; margin: 16px 0; }
  .ref { font-family: Menlo, monospace; font-size: 20px; letter-spacing: 2px; background: #E3F0F8; padding: 12px; border-radius: 8px; text-align: center; }
  .pie { color: #64748B; font-size: 12px; margin-top: 32px; }
`;

const escapar = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

// Crea el PDF y abre el menú para guardarlo o compartirlo. Si eso falla en el teléfono, abre la
// pantalla de impresión, que también deja «Guardar como PDF».
async function compartirPdf(html: string, titulo: string) {
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  try {
    const { uri } = await Print.printToFileAsync({ html, base64: false });
    if (!(await Sharing.isAvailableAsync())) throw new Error('Compartir no está disponible');
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: titulo });
  } catch (primero) {
    try {
      await Print.printAsync({ html });
    } catch {
      throw primero;
    }
  }
}

const fila = (a: string, b: string) => `<tr><td>${escapar(a)}</td><td class="v">${escapar(b)}</td></tr>`;

const encabezado = (familia: Familia) => `<p class="marca">SINAGUA</p>
    <p class="sub">Comité del agua · ${escapar(familia.comunidad)}</p>`;

export async function descargarComprobante(familia: Familia, recibo: Recibo) {
  const html = `<html><head><meta charset="utf-8"><style>${estiloBase}</style></head><body>
    ${encabezado(familia)}
    <h2>Comprobante de pago</h2>
    <table>
      ${fila('Folio', recibo.folio)}
      ${recibo.fecha ? fila('Fecha de pago', fechaNumerica(recibo.fecha)) : ''}
      ${fila('Titular', familia.titular)}
      ${familia.direccion ? fila('Domicilio', familia.direccion) : ''}
      ${recibo.cobrador ? fila('Cobró', recibo.cobrador) : ''}
    </table>
    <h2 style="margin-top:24px">Conceptos</h2>
    <table>${recibo.conceptos.map((c) => fila(c.concepto, dinero(c.monto))).join('')}</table>
    <p class="total">${dinero(recibo.total)}</p>
    <p class="pie">Este comprobante se generó desde la app SINAGUA.</p>
  </body></html>`;
  await compartirPdf(html, `Comprobante ${recibo.folio}`);
}

export async function descargarFichaDePago(familia: Familia, cuenta: Cuenta) {
  const html = `<html><head><meta charset="utf-8"><style>${estiloBase}</style></head><body>
    ${encabezado(familia)}
    <h2>Ficha de pago</h2>
    <table>
      ${fila('Titular', familia.titular)}
      ${familia.direccion ? fila('Domicilio', familia.direccion) : ''}
      ${cuenta.fechaLimite ? fila('Fecha límite', fechaLarga(cuenta.fechaLimite)) : ''}
    </table>
    <h2 style="margin-top:24px">Conceptos</h2>
    <table>${cuenta.conceptos.map((c) => fila(c.concepto, dinero(c.monto))).join('')}</table>
    <p class="total">Total: ${dinero(cuenta.total)}</p>
    <p>Referencia</p>
    <div class="ref">${escapar(cuenta.referencia)}</div>
    <p class="pie">Presenta esta ficha al cobrador o en la caja del comité.</p>
  </body></html>`;
  await compartirPdf(html, 'Ficha de pago');
}

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import QRCode from 'qrcode';
import { WEB_URL } from './api';
import { LOGO_SVG } from './logoSvg';

export interface Certificado {
  codigo: string;
  tipo: 'donante' | 'voluntario';
  categoria?: string;
  nombre: string;
  desde?: string | null;
  emitido: string;
  datos: { kg: number; donaciones: number; entregas: number; organizaciones: number; personas: number; registros: number };
}

const num = (n: number) => n.toLocaleString('es-BO', { maximumFractionDigits: 1 });
const fechaLarga = (v: string | Date) => new Date(v).toLocaleDateString('es-BO', { timeZone: 'America/La_Paz', day: 'numeric', month: 'long', year: 'numeric' });
const html = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const urlVerificacion = (codigo: string) => `${WEB_URL}/reconocimientos?codigo=${encodeURIComponent(codigo)}`;

/** Lo que el certificado reconoce, solo con lo que la persona sí hizo (mismas frases que la web). */
export function logros(c: Pick<Certificado, 'tipo' | 'datos'>) {
  const d = c.datos;
  const l: { cifra: string; texto: string }[] = [];
  if (c.tipo === 'donante') {
    if (d.kg > 0) l.push({ cifra: `${num(d.kg)} kg`, texto: 'de alimentos donados' });
    if (d.donaciones > 0) l.push({ cifra: num(d.donaciones), texto: d.donaciones === 1 ? 'donación recibida' : 'donaciones recibidas' });
  } else {
    if (d.entregas > 0) l.push({ cifra: num(d.entregas), texto: d.entregas === 1 ? 'entrega a su cargo' : 'entregas a su cargo' });
    if (d.personas > 0) l.push({ cifra: num(d.personas), texto: 'personas alcanzadas' });
    if (d.registros > 0) l.push({ cifra: num(d.registros), texto: 'registros de trazabilidad' });
  }
  if (c.tipo === 'donante' && d.entregas > 0) l.push({ cifra: num(d.entregas), texto: d.entregas === 1 ? 'entrega a la que llegó' : 'entregas a las que llegó' });
  if (d.organizaciones > 0) l.push({ cifra: num(d.organizaciones), texto: d.organizaciones === 1 ? 'organización beneficiada' : 'organizaciones beneficiadas' });
  return l.slice(0, 4);
}

/** El mismo certificado de la web (A4 horizontal, código y QR), como página HTML para imprimirla en PDF. */
async function paginaCertificado(c: Certificado) {
  const qr = await QRCode.toString(urlVerificacion(c.codigo), { type: 'svg', margin: 0, color: { dark: '#2e1f16', light: '#ffffff' } });
  const papel = c.tipo === 'donante' ? (c.categoria === 'persona' ? 'como donante' : 'como empresa o institución donante') : 'como voluntario o voluntaria';
  const desde = c.desde ? ` desde el ${fechaLarga(c.desde)}` : '';
  const host = WEB_URL.replace(/^https?:\/\//, '');
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Certificado de reconocimiento - ${html(c.nombre)}</title>
<style>
@page { size: A4 landscape; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body { width: 297mm; height: 210mm; }
body { background: #fdf6ec; color: #2e1f16; font-family: Helvetica, Arial, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.hoja { position: relative; width: 297mm; height: 210mm; overflow: hidden; }
.marco { position: absolute; inset: 9mm; border: 1.6mm solid #c02126; }
.marco2 { position: absolute; inset: 12.5mm; border: 0.4mm solid #f39900; }
.franja { position: absolute; left: 12.5mm; right: 12.5mm; bottom: 15.1mm; height: 1.4mm; display: flex; }
.franja i { flex: 1; } .r { background: #d52b1e; } .a { background: #f9e400; } .v { background: #007a33; }
.centro { position: absolute; left: 30mm; right: 30mm; top: 18mm; text-align: center; }
.logo { width: 26mm; height: 26mm; margin: 0 auto; } .logo svg { width: 100%; height: 100%; }
.banco { margin-top: 4mm; font-weight: bold; font-size: 11pt; letter-spacing: 1.2mm; color: #6e6056; }
h1 { font-family: 'Times New Roman', Times, serif; font-size: 34pt; margin-top: 2mm; }
.otorga { font-size: 12pt; color: #6e6056; margin-top: 3mm; }
.nombre { font-family: 'Times New Roman', Times, serif; font-style: italic; font-weight: bold; font-size: 30pt; color: #c02126; margin: 3mm auto 0; padding-bottom: 1mm; border-bottom: 0.5mm solid #f39900; display: inline-block; min-width: 150mm; }
.motivo { font-size: 11.5pt; line-height: 1.45; margin: 4mm auto 0; max-width: 207mm; }
.logros { display: flex; justify-content: center; gap: 8mm; margin-top: 5mm; }
.logro { width: 46mm; background: #fff; border: 0.3mm solid #e8dccc; border-radius: 3mm; padding: 2.5mm 2mm; }
.logro b { display: block; color: #c02126; font-size: 15pt; } .logro span { font-size: 8pt; color: #6e6056; }
.pie { position: absolute; left: 34mm; right: 34mm; bottom: 22mm; display: flex; justify-content: space-between; align-items: flex-end; }
.firma { text-align: center; width: 70mm; }
.sello { width: 19mm; height: 19mm; margin: 0 auto 2mm; border: 0.6mm solid #c02126; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #c02126; font-weight: bold; font-size: 5.4pt; line-height: 1.25; }
.linea { border-top: 0.35mm solid #2e1f16; padding-top: 1.5mm; font-weight: bold; font-size: 9.5pt; }
.emitido { font-size: 8.5pt; color: #6e6056; margin-top: 1mm; }
.verifica { display: flex; gap: 4mm; align-items: center; text-align: right; font-size: 8pt; color: #6e6056; line-height: 1.5; }
.verifica code { display: block; font-family: Courier, monospace; font-weight: bold; font-size: 11pt; color: #2e1f16; margin-top: 1mm; }
.qr { width: 24mm; height: 24mm; } .qr svg { width: 100%; height: 100%; }
</style></head><body><div class="hoja">
<div class="marco"></div><div class="marco2"></div>
<div class="franja"><i class="r"></i><i class="a"></i><i class="v"></i></div>
<div class="centro">
  <div class="logo">${LOGO_SVG}</div>
  <div class="banco">BANCO DE ALIMENTOS DE BOLIVIA</div>
  <h1>Certificado de reconocimiento</h1>
  <div class="otorga">Se otorga el presente certificado a</div>
  <div class="nombre">${html(c.nombre)}</div>
  <p class="motivo">por su compromiso solidario ${papel} del Banco de Alimentos de Bolivia${desde}, ayudando a que alimentos en buen estado lleguen a personas en situación de vulnerabilidad, con trazabilidad desde la bodega hasta la mesa.</p>
  <div class="logros">${logros(c)
    .map((g) => `<div class="logro"><b>${html(g.cifra)}</b><span>${html(g.texto)}</span></div>`)
    .join('')}</div>
</div>
<div class="pie">
  <div class="firma"><div class="sello">BANCO DE<br>ALIMENTOS<br>DE BOLIVIA</div><div class="linea">Banco de Alimentos de Bolivia</div><div class="emitido">Emitido el ${fechaLarga(c.emitido)}</div></div>
  <div class="verifica"><div>Verifica este certificado<br>escaneando el código QR o en<br>${html(host)}/reconocimientos<code>${html(c.codigo)}</code></div><div class="qr">${qr}</div></div>
</div>
</div></body></html>`;
}

/** A4 horizontal en puntos */
const ANCHO = 842;
const ALTO = 595;

/** Abre la vista previa del sistema: ahí se ve el certificado y se puede imprimir o guardar como PDF. */
export async function verCertificado(c: Certificado) {
  await Print.printAsync({ html: await paginaCertificado(c), width: ANCHO, height: ALTO, orientation: Print.Orientation.landscape });
}

/** Genera el PDF y abre el menú para guardarlo o enviarlo (WhatsApp, correo, Drive, Archivos…). */
export async function compartirCertificado(c: Certificado) {
  const { uri } = await Print.printToFileAsync({ html: await paginaCertificado(c), width: ANCHO, height: ALTO });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Este teléfono no permite compartir archivos. Usa «Ver certificado» y guárdalo como PDF.');
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: `Certificado de ${c.nombre}` });
}

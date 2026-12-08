export interface Certificado {
  codigo: string;
  tipo: 'donante' | 'voluntario';
  categoria?: string;
  nombre: string;
  desde?: string | null;
  emitido: string;
  datos: { kg: number; donaciones: number; entregas: number; organizaciones: number; personas: number; registros: number };
}

const ROJO: [number, number, number] = [192, 33, 38];
const NARANJA: [number, number, number] = [243, 153, 0];
const PELAJE: [number, number, number] = [46, 31, 22];
const SUAVE: [number, number, number] = [110, 96, 86];
const CREMA: [number, number, number] = [253, 246, 236];

const num = (n: number) => n.toLocaleString('es-BO', { maximumFractionDigits: 1 });
const fechaLarga = (v: string | Date) => new Date(v).toLocaleDateString('es-BO', { timeZone: 'America/La_Paz', dateStyle: 'long' });

async function svgPng(ruta: string, lado = 300): Promise<string | null> {
  try {
    const img = new Image();
    img.src = ruta;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = c.height = lado;
    c.getContext('2d')!.drawImage(img, 0, 0, lado, lado);
    return c.toDataURL('image/png');
  } catch {
    return null;
  }
}

export const urlVerificacion = (codigo: string) => `${window.location.origin}/reconocimientos?codigo=${encodeURIComponent(codigo)}`;

/** Lo que el certificado reconoce, en frases cortas y solo con lo que la persona sí hizo */
export function logros(c: Certificado) {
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

/** Certificado de reconocimiento en A4 horizontal, con código y QR para verificarlo. */
export async function descargarCertificado(c: Certificado) {
  const [{ jsPDF }, QR] = await Promise.all([import('jspdf'), import('qrcode')]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  const W = 297;
  const H = 210;
  const color = (k: [number, number, number]) => doc.setTextColor(k[0], k[1], k[2]);
  const [logo, qr] = await Promise.all([
    svgPng('/marca/jucumari.svg', 420),
    QR.toDataURL(urlVerificacion(c.codigo), { margin: 0, width: 360, color: { dark: '#2e1f16', light: '#ffffff' } }),
  ]);

  /* Fondo y marco doble */
  doc.setFillColor(...CREMA);
  doc.rect(0, 0, W, H, 'F');
  doc.setDrawColor(...ROJO);
  doc.setLineWidth(1.6);
  doc.rect(9, 9, W - 18, H - 18, 'S');
  doc.setDrawColor(...NARANJA);
  doc.setLineWidth(0.4);
  doc.rect(12.5, 12.5, W - 25, H - 25, 'S');
  // Esquinas decorativas
  doc.setFillColor(...NARANJA);
  for (const [x, y] of [[12.5, 12.5], [W - 12.5, 12.5], [12.5, H - 12.5], [W - 12.5, H - 12.5]] as const) doc.circle(x, y, 1.6, 'F');
  // Franja tricolor de Bolivia al pie
  const franja = (W - 25) / 3;
  ([[213, 43, 30], [249, 228, 0], [0, 122, 51]] as const).forEach((k, i) => {
    doc.setFillColor(k[0], k[1], k[2]);
    doc.rect(12.5 + i * franja, H - 16.5, franja, 1.4, 'F');
  });

  /* Encabezado */
  if (logo) doc.addImage(logo, 'PNG', W / 2 - 13, 18, 26, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  color(SUAVE);
  doc.text('BANCO DE ALIMENTOS DE BOLIVIA', W / 2, 51, { align: 'center', charSpace: 1.2 });
  doc.setFont('times', 'bold');
  doc.setFontSize(34);
  color(PELAJE);
  doc.text('Certificado de reconocimiento', W / 2, 66, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  color(SUAVE);
  doc.text('Se otorga el presente certificado a', W / 2, 77, { align: 'center' });

  /* Nombre */
  doc.setFont('times', 'bolditalic');
  let tam = 30;
  doc.setFontSize(tam);
  while (doc.getTextWidth(c.nombre) > W - 80 && tam > 18) doc.setFontSize(--tam);
  color(ROJO);
  doc.text(c.nombre, W / 2, 91, { align: 'center' });
  doc.setDrawColor(...NARANJA);
  doc.setLineWidth(0.5);
  doc.line(W / 2 - 75, 95, W / 2 + 75, 95);

  /* Motivo */
  const papel = c.tipo === 'donante' ? (c.categoria === 'persona' ? 'como donante' : 'como empresa o institución donante') : 'como voluntario o voluntaria';
  const desde = c.desde ? ` desde el ${fechaLarga(c.desde)}` : '';
  const motivo = `por su compromiso solidario ${papel} del Banco de Alimentos de Bolivia${desde}, ayudando a que alimentos en buen estado lleguen a personas en situación de vulnerabilidad, con trazabilidad desde la bodega hasta la mesa.`;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  color(PELAJE);
  const lineas = doc.splitTextToSize(motivo, W - 90) as string[];
  lineas.forEach((l, i) => doc.text(l, W / 2, 104 + i * 6, { align: 'center' }));

  /* Logros */
  const lista = logros(c);
  const yL = 104 + lineas.length * 6 + 6;
  const anchoCaja = 46;
  const sep = 8;
  const total = lista.length * anchoCaja + (lista.length - 1) * sep;
  lista.forEach((g, i) => {
    const x = W / 2 - total / 2 + i * (anchoCaja + sep);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(232, 220, 204);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, yL, anchoCaja, 21, 3, 3, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    color(ROJO);
    doc.text(g.cifra, x + anchoCaja / 2, yL + 9.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    color(SUAVE);
    doc.text(g.texto, x + anchoCaja / 2, yL + 15.5, { align: 'center', maxWidth: anchoCaja - 4 });
  });

  /* Pie: firma institucional, fecha y verificación */
  const yP = H - 44;
  doc.setDrawColor(...PELAJE);
  doc.setLineWidth(0.35);
  doc.line(34, yP + 12, 104, yP + 12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  color(PELAJE);
  doc.text('Banco de Alimentos de Bolivia', 69, yP + 17, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  color(SUAVE);
  doc.text(`Emitido el ${fechaLarga(c.emitido)}`, 69, yP + 22, { align: 'center' });
  // Sello
  doc.setDrawColor(...ROJO);
  doc.setLineWidth(0.6);
  doc.circle(69, yP + 1, 9.5, 'S');
  doc.setLineWidth(0.25);
  doc.circle(69, yP + 1, 8, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.4);
  color(ROJO);
  doc.text('BANCO DE', 69, yP - 1.2, { align: 'center' });
  doc.text('ALIMENTOS', 69, yP + 1.2, { align: 'center' });
  doc.text('DE BOLIVIA', 69, yP + 3.6, { align: 'center' });

  doc.addImage(qr, 'PNG', W - 34 - 24, yP - 6, 24, 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  color(SUAVE);
  doc.text('Verifica este certificado', W - 34 - 28, yP + 2, { align: 'right' });
  doc.text('escaneando el código QR o en', W - 34 - 28, yP + 6.5, { align: 'right' });
  doc.text(`${window.location.host}/reconocimientos`, W - 34 - 28, yP + 11, { align: 'right' });
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  color(PELAJE);
  doc.text(c.codigo, W - 34 - 28, yP + 17.5, { align: 'right' });

  doc.setProperties({
    title: `Certificado de reconocimiento - ${c.nombre}`,
    subject: `Código ${c.codigo}`,
    author: 'Banco de Alimentos de Bolivia',
    creator: 'Sistema de trazabilidad BAB',
  });
  const archivo = `Certificado_BAB_${c.nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_')}_${c.codigo}.pdf`;
  doc.save(archivo);
}

import { etiqueta } from './formato';
import { CONTACTO_BAB, FECHA_TERMINOS, seccionesPara, VERSION_TERMINOS } from './terminos';

export interface FirmaContrato {
  _id: string;
  nombreCuenta: string;
  email: string;
  rol: string;
  nombreFirma: string;
  documento?: string;
  firma?: string;
  version: string;
  ip?: string;
  dispositivo?: string;
  fecha: string;
  codigo?: string;
}

const ROJO: [number, number, number] = [192, 33, 38];
const PELAJE: [number, number, number] = [46, 31, 22];
const SUAVE: [number, number, number] = [110, 96, 86];
const LINEA: [number, number, number] = [214, 205, 194];
const CREMA: [number, number, number] = [253, 246, 236];

const fechaLarga = (v: string | Date) =>
  new Date(v).toLocaleString('es-BO', { timeZone: 'America/La_Paz', dateStyle: 'long', timeStyle: 'short' });

/* El logo es SVG: se dibuja en un canvas para meterlo al PDF como PNG */
async function logoPng(): Promise<string | null> {
  try {
    const img = new Image();
    img.src = '/marca/jucumari-icono.svg';
    await img.decode();
    const c = document.createElement('canvas');
    c.width = c.height = 240;
    c.getContext('2d')!.drawImage(img, 0, 0, 240, 240);
    return c.toDataURL('image/png');
  } catch {
    return null;
  }
}

function dispositivoLegible(ua?: string) {
  if (!ua) return 'No registrado';
  const so = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'otro sistema';
  const nav = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : /okhttp|Expo|ReactNative|CFNetwork/i.test(ua) ? 'aplicación móvil del Banco' : 'navegador';
  return `${nav} en ${so}`;
}

/** Arma el contrato de adhesión firmado (términos + firma + registro electrónico) y lo descarga como PDF. */
export async function descargarContrato(f: FirmaContrato) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const ANCHO = 210;
  const ALTO = 297;
  const M = 22; // margen
  const UTIL = ANCHO - 2 * M;
  const PIE = ALTO - 16;
  const codigo = f.codigo ?? f._id.slice(-12).toUpperCase();
  const logo = await logoPng();
  let y = 0;

  const color = (c: [number, number, number]) => doc.setTextColor(c[0], c[1], c[2]);
  const encabezado = (primera: boolean) => {
    doc.setFillColor(...ROJO);
    doc.rect(0, 0, ANCHO, 3, 'F');
    if (logo) doc.addImage(logo, 'PNG', M, 9, primera ? 17 : 11, primera ? 17 : 11);
    const x = M + (primera ? 21 : 14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(primera ? 13 : 10);
    color(PELAJE);
    doc.text('Banco de Alimentos de Bolivia', x, primera ? 16 : 15.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(primera ? 9 : 8);
    color(SUAVE);
    doc.text('Sistema de trazabilidad de donaciones', x, primera ? 21 : 19.5);
    doc.setFontSize(8);
    doc.text(`Constancia ${codigo}`, ANCHO - M, primera ? 16 : 15.5, { align: 'right' });
    doc.text(`Versión ${f.version}`, ANCHO - M, primera ? 21 : 19.5, { align: 'right' });
    doc.setDrawColor(...LINEA);
    doc.setLineWidth(0.3);
    const yl = primera ? 30 : 24;
    doc.line(M, yl, ANCHO - M, yl);
    y = yl + (primera ? 12 : 9);
  };
  const nuevaPagina = () => {
    doc.addPage();
    encabezado(false);
  };
  const espacio = (alto: number) => {
    if (y + alto > PIE - 6) nuevaPagina();
  };
  const parrafo = (texto: string, opciones: { tam?: number; negrita?: boolean; col?: [number, number, number]; interlineado?: number; sangria?: number } = {}) => {
    const tam = opciones.tam ?? 10;
    const alto = tam * 0.3528 * (opciones.interlineado ?? 1.45);
    doc.setFont('helvetica', opciones.negrita ? 'bold' : 'normal');
    doc.setFontSize(tam);
    color(opciones.col ?? PELAJE);
    const lineas = doc.splitTextToSize(texto, UTIL - (opciones.sangria ?? 0)) as string[];
    for (const l of lineas) {
      espacio(alto);
      doc.text(l, M + (opciones.sangria ?? 0), y);
      y += alto;
    }
  };

  /* ---------- Portada del contrato ---------- */
  encabezado(true);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  color(PELAJE);
  for (const l of doc.splitTextToSize('CONTRATO DE ADHESIÓN A LOS TÉRMINOS Y CONDICIONES DE USO', UTIL) as string[]) {
    doc.text(l, ANCHO / 2, y, { align: 'center' });
    y += 8;
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  color(SUAVE);
  doc.text(`Sistema de trazabilidad del Banco de Alimentos de Bolivia · Versión ${f.version}`, ANCHO / 2, y, { align: 'center' });
  y += 11;

  /* Partes */
  const partes = [
    'De una parte, el BANCO DE ALIMENTOS DE BOLIVIA, en adelante «el Banco».',
    `De otra parte, ${f.nombreFirma.toUpperCase()}${f.documento ? `, con cédula de identidad N° ${f.documento}` : ''}, titular de la cuenta ${f.email} registrada a nombre de «${f.nombreCuenta}» con el rol de ${etiqueta(f.rol)}, en adelante «el Usuario».`,
    'El Usuario declara que leyó los términos y condiciones de uso y el Aviso de privacidad del sistema, que los comprende y que se adhiere a ellos de forma libre y voluntaria, conforme a las cláusulas siguientes.',
  ];
  doc.setFontSize(10);
  const altoPartes = partes.reduce((s, p) => s + (doc.splitTextToSize(p, UTIL - 12) as string[]).length * 5.1, 0) + 8;
  doc.setFillColor(...CREMA);
  doc.setDrawColor(...LINEA);
  doc.roundedRect(M, y - 5, UTIL, altoPartes, 2.5, 2.5, 'FD');
  doc.setFillColor(...ROJO);
  doc.rect(M, y - 5, 1.4, altoPartes, 'F');
  y += 1;
  for (const p of partes) {
    parrafo(p, { sangria: 6, interlineado: 1.45 });
  }
  y += 9;

  /* Cláusulas */
  parrafo('CLÁUSULAS', { tam: 11, negrita: true, col: ROJO });
  y += 2;
  for (const s of seccionesPara(f.rol)) {
    espacio(16);
    parrafo(s.titulo.toUpperCase(), { tam: 10, negrita: true });
    y += 1;
    for (const p of s.parrafos) {
      parrafo(p, { tam: 9.5 });
      y += 2;
    }
    y += 2.5;
  }
  if (f.version !== VERSION_TERMINOS) {
    parrafo(
      `Nota: el texto de las cláusulas corresponde a la versión ${VERSION_TERMINOS}, vigente al generar este documento. El Usuario firmó la versión ${f.version}.`,
      { tam: 8.5, col: SUAVE },
    );
    y += 3;
  }

  /* ---------- Firmas ---------- */
  if (y + 96 > PIE - 6) nuevaPagina();
  y += 4;
  parrafo('CONFORMIDAD', { tam: 11, negrita: true, col: ROJO });
  parrafo(`En constancia de su aceptación, el Usuario firma el presente contrato de adhesión el ${fechaLarga(f.fecha)} (hora de Bolivia).`, { tam: 9.5 });
  y += 6;
  const col = (UTIL - 14) / 2;
  const yFirma = y;
  if (f.firma) {
    const props = doc.getImageProperties(f.firma);
    const alto = Math.min(26, (col * props.height) / props.width);
    const ancho = (alto * props.width) / props.height;
    doc.addImage(f.firma, 'PNG', M + (col - ancho) / 2, yFirma, ancho, alto);
  }
  const yLinea = yFirma + 28;
  doc.setDrawColor(...PELAJE);
  doc.setLineWidth(0.35);
  doc.line(M + 4, yLinea, M + col - 4, yLinea);
  doc.line(M + col + 14 + 4, yLinea, ANCHO - M - 4, yLinea);
  const centro1 = M + col / 2;
  const centro2 = M + col + 14 + col / 2;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  color(PELAJE);
  doc.text(f.nombreFirma, centro1, yLinea + 5, { align: 'center', maxWidth: col });
  doc.text('Banco de Alimentos de Bolivia', centro2, yLinea + 5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  color(SUAVE);
  doc.text(f.documento ? `C.I. ${f.documento} · EL USUARIO` : 'EL USUARIO', centro1, yLinea + 10, { align: 'center' });
  doc.text('Aceptación registrada en el sistema', centro2, yLinea + 10, { align: 'center' });
  // Sello del Banco: el registro electrónico hace las veces de firma de la institución
  doc.setDrawColor(...ROJO);
  doc.setLineWidth(0.6);
  doc.circle(centro2, yFirma + 13, 12, 'S');
  doc.setLineWidth(0.25);
  doc.circle(centro2, yFirma + 13, 10.4, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  color(ROJO);
  doc.text('BANCO DE', centro2, yFirma + 10.2, { align: 'center' });
  doc.text('ALIMENTOS', centro2, yFirma + 13, { align: 'center' });
  doc.text('DE BOLIVIA', centro2, yFirma + 15.8, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(4.4);
  doc.text('REGISTRO DIGITAL', centro2, yFirma + 18.6, { align: 'center' });
  y = yLinea + 20;

  /* Registro electrónico */
  const filas: [string, string][] = [
    ['Fecha y hora de la firma', `${fechaLarga(f.fecha)} (America/La_Paz)`],
    ['Versión aceptada', `${f.version}${f.version === VERSION_TERMINOS ? ` (vigente desde el ${FECHA_TERMINOS})` : ''}`],
    ['Cuenta', `${f.nombreCuenta} · ${f.email}`],
    ['Dirección IP', f.ip ?? 'No registrada'],
    ['Dispositivo', dispositivoLegible(f.dispositivo)],
    ['N° de registro', f._id],
    ['Código de verificación', codigo],
  ];
  const altoTabla = filas.length * 6.4 + 12;
  espacio(altoTabla + 4);
  doc.setFillColor(248, 245, 241);
  doc.setDrawColor(...LINEA);
  doc.roundedRect(M, y, UTIL, altoTabla, 2.5, 2.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  color(PELAJE);
  doc.text('REGISTRO ELECTRÓNICO DE LA ACEPTACIÓN', M + 5, y + 7);
  let yf = y + 13.5;
  for (const [k, v] of filas) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    color(SUAVE);
    doc.text(k, M + 5, yf);
    doc.setFont(k === 'Código de verificación' ? 'courier' : 'helvetica', 'bold');
    color(PELAJE);
    doc.text(v, M + 52, yf, { maxWidth: UTIL - 57 });
    yf += 6.4;
  }
  y += altoTabla + 7;
  parrafo(
    `La firma manuscrita digitalizada y los datos del registro electrónico se guardan en el sistema del Banco como constancia de la aceptación y no pueden modificarse. El código de verificación se calcula a partir de la firma y de estos datos: si el documento se altera, deja de coincidir con el del sistema. Consultas: ${CONTACTO_BAB}.`,
    { tam: 7.8, col: SUAVE, interlineado: 1.4 },
  );

  /* Pie con número de página en todas las hojas */
  const total = doc.getNumberOfPages();
  const generado = fechaLarga(new Date());
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setDrawColor(...LINEA);
    doc.setLineWidth(0.3);
    doc.line(M, PIE - 3, ANCHO - M, PIE - 3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    color(SUAVE);
    doc.text(`Contrato de adhesión · ${f.nombreFirma} · Código ${codigo}`, M, PIE + 1.5);
    doc.text(`Página ${i} de ${total}`, ANCHO - M, PIE + 1.5, { align: 'right' });
    doc.text(`Generado el ${generado}`, M, PIE + 5.5);
  }

  doc.setProperties({
    title: `Contrato de adhesión - ${f.nombreFirma}`,
    subject: `Términos y condiciones de uso, versión ${f.version}`,
    author: 'Banco de Alimentos de Bolivia',
    creator: 'Sistema de trazabilidad BAB',
  });
  const archivo = `Contrato_BAB_${f.nombreFirma.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_')}_${f.version}.pdf`;
  doc.save(archivo);
}

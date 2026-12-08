/** Normaliza un nombre o documento para detectar duplicados: sin tildes, minúsculas, sin signos ni espacios dobles. */
export function normalizar(texto: string | undefined | null): string {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9ñ ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** NIT o carnet sin espacios, puntos ni guiones (el complemento y la extensión se quitan): "1234567-1B LP" → "12345671b" */
export function normalizarDocumento(doc: string | undefined | null): string {
  return String(doc ?? '')
    .toLowerCase()
    .replace(/\b(lp|cb|sc|or|pt|ch|tj|be|pa)\b/g, '')
    .replace(/[^a-z0-9]/g, '');
}

const UNIDADES = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
const DIEZ_A_VEINTINUEVE = [
  'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve',
];
const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const CENTENAS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];

function hastaMil(n: number): string {
  if (n === 0) return '';
  if (n === 100) return 'cien';
  const c = Math.floor(n / 100);
  const resto = n % 100;
  let texto = CENTENAS[c];
  if (resto > 0) {
    let r: string;
    if (resto < 10) r = UNIDADES[resto];
    else if (resto < 30) r = DIEZ_A_VEINTINUEVE[resto - 10];
    else r = DECENAS[Math.floor(resto / 10)] + (resto % 10 ? ` y ${UNIDADES[resto % 10]}` : '');
    texto = texto ? `${texto} ${r}` : r;
  }
  return texto;
}

/** Parte entera en letras, como en las facturas bolivianas: 1250 → "un mil doscientos cincuenta" */
export function enteroEnLetras(n: number): string {
  n = Math.floor(Math.abs(n));
  if (n === 0) return 'cero';
  const millones = Math.floor(n / 1_000_000);
  const miles = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  const partes: string[] = [];
  if (millones) partes.push(millones === 1 ? 'un millón' : `${apocopar(enteroEnLetras(millones))} millones`);
  if (miles) partes.push(`${apocopar(hastaMil(miles))} mil`);
  if (resto) partes.push(hastaMil(resto));
  return partes.join(' ');
}

const apocopar = (t: string) => (t.endsWith('veintiuno') ? t.replace(/veintiuno$/, 'veintiún') : t.replace(/uno$/, 'un'));

/** "Son: un mil doscientos cincuenta 50/100 bolivianos" */
export function montoEnLetras(monto: number): string {
  const centavos = Math.round((monto - Math.floor(monto)) * 100);
  const entero = Math.floor(monto + (centavos === 100 ? 1 : 0));
  const literal = enteroEnLetras(entero);
  return `${literal.charAt(0).toUpperCase()}${literal.slice(1)} ${String(centavos === 100 ? 0 : centavos).padStart(2, '0')}/100 bolivianos`;
}

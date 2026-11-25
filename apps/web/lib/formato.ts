/** Utilidades de formato para mostrar datos en pantalla. */

export function leer(obj: unknown, ruta: string): unknown {
  return ruta.split('.').reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string, unknown>)[k]), obj);
}

export function escribir(obj: Record<string, unknown>, ruta: string, valor: unknown) {
  const partes = ruta.split('.');
  let actual: Record<string, unknown> = obj;
  partes.slice(0, -1).forEach((p) => {
    if (typeof actual[p] !== 'object' || actual[p] === null) actual[p] = {};
    actual = actual[p] as Record<string, unknown>;
  });
  actual[partes[partes.length - 1]] = valor;
}

export const fecha = (v: unknown) =>
  v ? new Date(String(v)).toLocaleDateString('es-BO', { timeZone: 'UTC' }) : '—';

export const bs = (v: unknown) =>
  `Bs ${Number(v ?? 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const num = (v: unknown) => Number(v ?? 0).toLocaleString('es-BO');

/** Muestra el nombre de una referencia ya rellenada por la API ({ _id, nombre }). */
export const ref = (v: unknown, campo = 'nombre') =>
  v && typeof v === 'object' ? String((v as Record<string, unknown>)[campo] ?? '—') : '—';

const ETIQUETAS: Record<string, string> = {
  institucion: 'Institución',
  inundacion: 'Inundación',
  sequia: 'Sequía',
  organizacion: 'Organización',
  donacion: 'Donación',
  conservacion: 'Conservación',
  campana: 'Campaña',
};

export const etiqueta = (v: unknown) => {
  const s = String(v ?? '');
  return ETIQUETAS[s] ?? (s ? s.charAt(0).toUpperCase() + s.slice(1) : '—');
};

/** Fecha local de hoy en formato AAAA-MM-DD (para campos date). */
export const hoy = () => new Date().toLocaleDateString('en-CA');

/** "Nuevo donante" / "Nueva donación": concordancia simple de género. */
export const nuevo = (singular: string) =>
  /(a|ón)$/.test(singular) ? `Nueva ${singular}` : `Nuevo ${singular}`;

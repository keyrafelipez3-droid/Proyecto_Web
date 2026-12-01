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

const zonaDe = (d: Date) => (d.getTime() % 86400000 === 0 ? 'UTC' : 'America/La_Paz');

export const fecha = (v: unknown) => {
  if (!v) return '—';
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('es-BO', { timeZone: zonaDe(d) });
};

export const fechaHora = (v: unknown) => {
  if (!v) return '—';
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('es-BO', { timeZone: 'America/La_Paz', dateStyle: 'short', timeStyle: 'short' });
};

export const bs = (v: unknown) =>
  `Bs ${Number(v ?? 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const num = (v: unknown) => Number(v ?? 0).toLocaleString('es-BO');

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

export const hoy = () => new Date().toLocaleDateString('en-CA');

export const nuevo = (singular: string) =>
  /(a|ón|ud)$/.test(singular) ? `Nueva ${singular}` : `Nuevo ${singular}`;

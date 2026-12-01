export const ZONA_BOLIVIA = '-04:00';
const MS_DIA = 86400000;
const MS_DESFASE = 4 * 3600000;

export const esSoloFecha = (d: Date) => d.getTime() % MS_DIA === 0;

export function diaLocal(valor: Date | string) {
  const d = new Date(valor);
  return (esSoloFecha(d) ? d : new Date(d.getTime() - MS_DESFASE)).toISOString().slice(0, 10);
}

export function fechaHoraLocal(valor: Date | string) {
  const d = new Date(valor);
  return new Date(d.getTime() - MS_DESFASE).toISOString().replace('T', ' ').slice(0, 16);
}

export const hoyLocal = () => new Date(Date.now() - MS_DESFASE).toISOString().slice(0, 10);

export const hoyCompacto = () => hoyLocal().replace(/-/g, '');

export const inicioDeHoy = () => new Date(`${hoyLocal()}T00:00:00.000Z`);

export function diaDe(campo: string, formato = '%Y-%m-%d') {
  return {
    $dateToString: {
      format: formato,
      date: campo,
      timezone: { $cond: [{ $eq: [{ $mod: [{ $toLong: campo }, MS_DIA] }, 0] }, 'UTC', ZONA_BOLIVIA] },
    },
  };
}

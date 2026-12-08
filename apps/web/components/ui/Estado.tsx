import { etiqueta } from '@/lib/formato';

const TONO: Record<string, string> = {
  activo: 'ok',
  activa: 'ok',
  verificada: 'ok',
  vigente: 'ok',
  recibida: 'ok',
  pendiente: 'atencion',
  anunciada: 'atencion',
  programada: 'info',
  registrada: 'info',
  reemplazado: 'neutro',
  vencido: 'peligro',
  rechazada: 'peligro',
  inactivo: 'neutro',
  inactiva: 'neutro',
  cerrada: 'neutro',
  abierto: 'peligro',
  cerrado: 'neutro',
  aprobada: 'ok',
  observada: 'atencion',
  suspendida: 'peligro',
  anulada: 'neutro',
  retenido: 'peligro',
};

export function Estado({ valor }: { valor?: string }) {
  if (!valor) return <>—</>;
  return <span className={`estado estado-${TONO[valor] ?? 'neutro'}`}>{etiqueta(valor)}</span>;
}

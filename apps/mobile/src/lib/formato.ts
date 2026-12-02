import { colores } from '../ui';

export const fecha = (v?: string) => (v ? new Date(v).toLocaleDateString('es-BO', { timeZone: 'UTC' }) : '—');

export const fechaHora = (v?: string) =>
  v
    ? new Date(v).toLocaleString('es-BO', {
        timeZone: 'America/La_Paz',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

export const diasPara = (v?: string) => (v ? Math.ceil((new Date(v).getTime() - Date.now()) / 86400000) : undefined);

export function vencimiento(v?: string): { texto: string; color: string } {
  const dias = diasPara(v);
  if (dias === undefined) return { texto: 'Sin vencimiento', color: colores.suave };
  if (dias < 0) return { texto: 'Vencido', color: colores.peligro };
  if (dias <= 7) return { texto: `Vence en ${dias} día(s)`, color: colores.peligro };
  if (dias <= 30) return { texto: `Vence en ${dias} días`, color: colores.naranja };
  return { texto: `Vence el ${fecha(v)}`, color: colores.verde };
}

export const ESTADO_SOLICITUD: Record<string, { texto: string; color: string }> = {
  pendiente: { texto: 'Pendiente', color: colores.naranja },
  aprobada: { texto: 'Aprobada', color: '#2563a8' },
  parcial: { texto: 'Entregada en parte', color: '#7a4fb3' },
  entregada: { texto: 'Entregada', color: colores.verde },
  rechazada: { texto: 'Rechazada', color: colores.peligro },
  cancelada: { texto: 'Cancelada', color: colores.suave },
};

export const PRIORIDAD: Record<string, { texto: string; color: string }> = {
  baja: { texto: 'Prioridad baja', color: colores.suave },
  media: { texto: 'Prioridad media', color: '#2563a8' },
  alta: { texto: 'Prioridad alta', color: colores.naranja },
  urgente: { texto: 'Urgente', color: colores.peligro },
};

export const TIPO_MOVIMIENTO: Record<string, { texto: string; color: string; signo: string }> = {
  entrada: { texto: 'Entrada', color: colores.verde, signo: '+' },
  salida: { texto: 'Salida', color: colores.primario, signo: '−' },
  traslado: { texto: 'Traslado', color: '#2563a8', signo: '' },
  ajuste: { texto: 'Ajuste', color: '#7a4fb3', signo: '±' },
  merma: { texto: 'Merma', color: colores.naranja, signo: '−' },
};

export const EMERGENCIA: Record<string, string> = {
  inundacion: 'Inundación',
  incendio: 'Incendio',
  sequia: 'Sequía',
  helada: 'Helada',
  crisis: 'Crisis',
};

export function beneficiario(s?: {
  organizacionId?: { nombre?: string } | null;
  emergenciaId?: { tipo?: string; zona?: string } | null;
}) {
  if (s?.organizacionId?.nombre) return s.organizacionId.nombre;
  if (s?.emergenciaId) return `Emergencia: ${EMERGENCIA[s.emergenciaId.tipo ?? ''] ?? s.emergenciaId.tipo} · ${s.emergenciaId.zona ?? ''}`;
  return 'Sin beneficiario';
}

export const puedeRevisar = (rol: string) => rol === 'administrador' || rol === 'coordinador';
export const puedeEntregar = (rol: string) => rol === 'administrador' || rol === 'coordinador' || rol === 'voluntario';

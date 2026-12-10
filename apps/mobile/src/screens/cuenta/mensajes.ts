import { colores } from '../../ui';

export interface MensajeChat {
  _id?: string;
  autorId: string;
  nombre: string;
  deBanco: boolean;
  texto: string;
  fecha: string;
}

export interface Conversacion {
  _id: string;
  tema: string;
  asunto: string;
  personaNombre: string;
  personaRol: string;
  entidad?: string;
  estado: 'abierta' | 'cerrada';
  ultimoMensaje: string;
  mensajes: MensajeChat[];
  sinLeer?: boolean;
}

export const TEMAS: { _id: string; nombre: string; detalle: string; color: string }[] = [
  { _id: 'reclamo', nombre: 'Reclamo', detalle: 'Algo salió mal (producto dañado, entrega incompleta…)', color: colores.peligro },
  { _id: 'urgente', nombre: 'Urgente', detalle: 'Necesitamos alimentos o ayuda pronto', color: colores.naranja },
  { _id: 'duda', nombre: 'Duda', detalle: 'Tengo una pregunta', color: '#2563a8' },
  { _id: 'sugerencia', nombre: 'Sugerencia', detalle: 'Una idea para mejorar', color: colores.verde },
  { _id: 'otro', nombre: 'Otro', detalle: 'Cualquier otro tema', color: colores.suave },
];

export const temaDe = (t: string) => TEMAS.find((x) => x._id === t) ?? TEMAS[TEMAS.length - 1];

/** Administración y coordinación responden en nombre del Banco */
export const esBanco = (rol: string) => rol === 'administrador' || rol === 'coordinador';

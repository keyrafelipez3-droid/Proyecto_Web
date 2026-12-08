import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

/** Temas con los que se agrupan los mensajes y los avisos del panel de notificaciones. */
export const TEMAS_MENSAJE = ['reclamo', 'urgente', 'duda', 'sugerencia', 'otro'] as const;
export type TemaMensaje = (typeof TEMAS_MENSAJE)[number];

@Schema({ _id: true, timestamps: false })
export class Mensaje {
  _id?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario', required: true })
  autorId: Types.ObjectId;

  @Prop({ required: true })
  nombre: string;

  /** true si lo escribió el Banco (administración o coordinación) */
  @Prop({ default: false })
  deBanco: boolean;

  @Prop({ required: true, maxlength: 2000 })
  texto: string;

  @Prop({ default: () => new Date() })
  fecha: Date;
}
const MensajeSchema = SchemaFactory.createForClass(Mensaje);

/**
 * Conversación entre una persona (organización, donante o voluntario) y el Banco.
 * Sirve para reclamos, pedidos urgentes, dudas y sugerencias; el panel de avisos la muestra por tema.
 */
@Schema({ collection: 'conversaciones', timestamps: true })
export class Conversacion {
  @Prop({ enum: TEMAS_MENSAJE, required: true, index: true })
  tema: TemaMensaje;

  @Prop({ required: true, trim: true, maxlength: 120 })
  asunto: string;

  /** La persona con la que conversa el Banco (dueña de la conversación) */
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario', required: true, index: true })
  personaId: Types.ObjectId;

  @Prop({ required: true })
  personaNombre: string;

  @Prop({ required: true })
  personaRol: string;

  /** Organización o donante al que pertenece la persona, si tiene */
  @Prop()
  entidad?: string;

  @Prop({ enum: ['abierta', 'cerrada'], default: 'abierta', index: true })
  estado: string;

  @Prop({ type: [MensajeSchema], default: [] })
  mensajes: Mensaje[];

  @Prop({ default: () => new Date(), index: true })
  ultimoMensaje: Date;

  /** El Banco ya leyó el último mensaje de la persona */
  @Prop({ default: false })
  leidoBanco: boolean;

  /** La persona ya leyó la última respuesta del Banco */
  @Prop({ default: true })
  leidoPersona: boolean;
}

export type ConversacionDocument = HydratedDocument<Conversacion>;
export const ConversacionSchema = SchemaFactory.createForClass(Conversacion);

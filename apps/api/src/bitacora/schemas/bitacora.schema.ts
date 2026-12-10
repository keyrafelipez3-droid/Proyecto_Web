import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const ACCIONES_BITACORA = [
  'crear',
  'editar',
  'desactivar',
  'login',
  'aprobar',
  'rechazar',
  'recibir',
  'retener',
  'liberar',
  'descargar',
  'restablecer-clave',
  'dos-pasos',
  'anonimizar',
] as const;
export type AccionBitacora = (typeof ACCIONES_BITACORA)[number];

@Schema({ collection: 'bitacora', timestamps: true })
export class Bitacora {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  usuarioId?: Types.ObjectId;

  @Prop({ enum: ACCIONES_BITACORA, required: true })
  accion: AccionBitacora;

  @Prop({ required: true })
  tabla: string;

  @Prop({ type: SchemaTypes.ObjectId })
  registroId?: Types.ObjectId;

  @Prop({ default: () => new Date() })
  fecha: Date;

  /** IP desde donde se hizo (con TRUST_PROXY_HOPS bien puesto, la del usuario y no la del proxy). */
  @Prop()
  ip?: string;

  /** Qué cambió: valor anterior y nuevo de cada campo editado (las contraseñas y firmas nunca se guardan). */
  @Prop({ type: [SchemaTypes.Mixed], default: undefined })
  cambios?: { campo: string; antes: unknown; despues: unknown }[];

  @Prop()
  detalle?: string;
}

export type BitacoraDocument = HydratedDocument<Bitacora>;
export const BitacoraSchema = SchemaFactory.createForClass(Bitacora);
BitacoraSchema.index({ tabla: 1, fecha: -1 });
BitacoraSchema.index({ usuarioId: 1, fecha: -1 });
BitacoraSchema.index({ registroId: 1, fecha: -1 });

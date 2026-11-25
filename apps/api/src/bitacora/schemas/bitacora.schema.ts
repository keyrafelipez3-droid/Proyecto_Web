import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export const ACCIONES_BITACORA = ['crear', 'editar', 'desactivar', 'login'] as const;
export type AccionBitacora = (typeof ACCIONES_BITACORA)[number];

/** Tabla 3: bitacora. Registro de auditoría. No se edita ni se borra. */
@Schema({ collection: 'bitacora', timestamps: true })
export class Bitacora {
  @Prop({ type: Types.ObjectId, ref: 'Usuario' })
  usuarioId?: Types.ObjectId;

  @Prop({ enum: ACCIONES_BITACORA, required: true })
  accion: AccionBitacora;

  @Prop({ required: true })
  tabla: string;

  @Prop({ type: Types.ObjectId })
  registroId?: Types.ObjectId;

  @Prop({ default: () => new Date() })
  fecha: Date;
}

export type BitacoraDocument = HydratedDocument<Bitacora>;
export const BitacoraSchema = SchemaFactory.createForClass(Bitacora);
BitacoraSchema.index({ tabla: 1, fecha: -1 });

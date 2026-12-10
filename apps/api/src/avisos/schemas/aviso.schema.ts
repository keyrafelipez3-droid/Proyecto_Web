import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const TIPOS_AVISO = ['info', 'atencion', 'peligro'] as const;

/** Aviso dentro del sistema (la campana). Si hay correo configurado, también se envía por correo. */
@Schema({ collection: 'avisos', timestamps: true })
export class Aviso {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario', required: true })
  usuarioId: Types.ObjectId;

  @Prop({ required: true })
  titulo: string;

  @Prop({ required: true })
  texto: string;

  @Prop()
  enlace?: string;

  @Prop({ enum: TIPOS_AVISO, default: 'info' })
  tipo: string;

  @Prop({ default: false })
  leido: boolean;

  /** "enviado", "sin-correo" (no hay servicio configurado) o el error del servicio de correo */
  @Prop()
  correo?: string;
}

export type AvisoDocument = HydratedDocument<Aviso>;
export const AvisoSchema = SchemaFactory.createForClass(Aviso);
AvisoSchema.index({ usuarioId: 1, leido: 1, createdAt: -1 });

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const TIPOS_ARCHIVO = ['documento', 'planilla', 'imagen', 'video'] as const;

@Schema({ collection: 'archivos', timestamps: true })
export class Archivo {
  @Prop({ required: true })
  url: string;

  @Prop({ required: true })
  publicId: string;

  @Prop({ enum: TIPOS_ARCHIVO, required: true })
  tipo: string;

  @Prop({ required: true })
  formato: string;

  @Prop({ required: true, min: 0 })
  tamanoBytes: number;

  @Prop()
  nombreOriginal?: string;

  @Prop({ required: true })
  tabla: string;

  @Prop({ type: SchemaTypes.ObjectId })
  registroId?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  subidoPor?: Types.ObjectId;

  @Prop({ default: true })
  activo: boolean;
}

export type ArchivoDocument = HydratedDocument<Archivo>;
export const ArchivoSchema = SchemaFactory.createForClass(Archivo);
ArchivoSchema.index({ tabla: 1, registroId: 1 });

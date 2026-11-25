import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const TIPOS_ARCHIVO = ['documento', 'planilla', 'imagen', 'video'] as const;

/** Tabla 19: archivos (subidos a Cloudinary). */
@Schema({ collection: 'archivos', timestamps: true })
export class Archivo {
  /** URL segura que devuelve Cloudinary. */
  @Prop({ required: true })
  url: string;

  /** Id de Cloudinary, para poder borrarlo o reemplazarlo. */
  @Prop({ required: true })
  publicId: string;

  @Prop({ enum: TIPOS_ARCHIVO, required: true })
  tipo: string;

  /** pdf, docx, xlsx, jpg, png, mp4 */
  @Prop({ required: true })
  formato: string;

  @Prop({ required: true, min: 0 })
  tamanoBytes: number;

  /** Nombre original del archivo. */
  @Prop()
  nombreOriginal?: string;

  /** A qué tabla pertenece (convenios, aportes, donaciones…). */
  @Prop({ required: true })
  tabla: string;

  /** Se completa después de crear el registro (PATCH /api/archivos/:id). */
  @Prop({ type: SchemaTypes.ObjectId })
  registroId?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  subidoPor?: Types.ObjectId;

  @Prop({ default: true })
  activo: boolean;
}

export type ArchivoDocument = HydratedDocument<Archivo>;
export const ArchivoSchema = SchemaFactory.createForClass(Archivo);

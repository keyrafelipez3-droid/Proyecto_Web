import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const TIPOS_CERTIFICADO = [
  'voluntariado',
  'donacion',
] as const;

@Schema({
  collection: 'certificados',
  timestamps: true,
})
export class Certificado {
  @Prop({ required: true, unique: true })
  codigo!: string;

  @Prop({
    enum: TIPOS_CERTIFICADO,
    required: true,
  })
  tipo!: string;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'Usuario',
  })
  usuarioId?: Types.ObjectId;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'Donante',
  })
  donanteId?: Types.ObjectId;

  @Prop({ required: true, trim: true })
  nombreBeneficiario!: string;

  @Prop({ required: true })
  descripcion!: string;

  @Prop({ default: 0, min: 0 })
  cantidadParticipaciones!: number;

  @Prop({ default: 0, min: 0 })
  pesoKg!: number;

  @Prop({ default: 0, min: 0 })
  montoBs!: number;

  @Prop({ required: true, default: Date.now })
  fechaEmision!: Date;

  @Prop({
    type: SchemaTypes.ObjectId,
    ref: 'Usuario',
    required: true,
  })
  emitidoPor!: Types.ObjectId;

  @Prop({ required: true })
  nombreAdministrador!: string;

  @Prop({ default: true })
  activo!: boolean;
}

export type CertificadoDocument =
  HydratedDocument<Certificado>;

export const CertificadoSchema =
  SchemaFactory.createForClass(Certificado);
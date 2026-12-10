import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';

/**
 * Constancia de que una persona aceptó y firmó una versión de los términos y condiciones.
 * Se guarda una por cada aceptación (no se edita ni se borra) para que el administrador
 * pueda demostrar quién aceptó qué versión, cuándo y desde dónde.
 */
@Schema({ collection: 'firmas_terminos', timestamps: { createdAt: 'fecha', updatedAt: false } })
export class FirmaTerminos {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario', required: true, index: true })
  usuarioId: Types.ObjectId;

  /** Copia del nombre, email y rol de la cuenta al momento de firmar */
  @Prop({ required: true })
  nombreCuenta: string;

  @Prop({ required: true })
  email: string;

  @Prop({ required: true })
  rol: string;

  /** Nombre completo que la persona escribió junto a su firma */
  @Prop({ required: true, trim: true })
  nombreFirma: string;

  /** Carnet de identidad u otro documento (opcional) */
  @Prop({ trim: true })
  documento?: string;

  /** Imagen PNG de la firma dibujada (data URL) */
  @Prop({ required: true, select: false })
  firma: string;

  @Prop({ required: true, index: true })
  version: string;

  @Prop()
  ip?: string;

  @Prop()
  dispositivo?: string;

  fecha?: Date;
}

export const FirmaTerminosSchema = SchemaFactory.createForClass(FirmaTerminos);

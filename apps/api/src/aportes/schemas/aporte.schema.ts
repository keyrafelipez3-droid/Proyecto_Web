import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const FORMAS_PAGO = ['efectivo', 'transferencia', 'qr', 'cheque'] as const;

@Schema({ collection: 'aportes', timestamps: true })
export class Aporte {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Donante', required: true })
  donanteId: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  monto: number;

  @Prop({ required: true })
  fecha: Date;

  @Prop({ enum: FORMAS_PAGO, required: true })
  formaPago: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Archivo' })
  comprobanteId?: Types.ObjectId;

  @Prop({ default: true })
  activo: boolean;
}

export type AporteDocument = HydratedDocument<Aporte>;
export const AporteSchema = SchemaFactory.createForClass(Aporte);
AporteSchema.index({ donanteId: 1, fecha: -1 });

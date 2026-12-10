import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const TIPOS_CONSTANCIA = ['especie', 'dinero'] as const;

@Schema({ _id: false })
export class DetalleConstancia {
  @Prop() producto: string;
  @Prop() unidad: string;
  @Prop() cantidad: number;
  @Prop() valorUnitario: number;
  @Prop() subtotal: number;
}

/**
 * Constancia de donación para el donante, con número correlativo y valor en Bs. Le sirve para deducir la
 * donación del Impuesto sobre las Utilidades de las Empresas (Ley 843, DS 24051 art. 18 inc. f).
 * Una por donación o aporte: si se pide otra vez, se devuelve la misma.
 */
@Schema({ collection: 'constancias', timestamps: true })
export class Constancia {
  @Prop({ required: true, unique: true }) numero: number;
  @Prop({ required: true, unique: true }) codigo: string;
  @Prop({ enum: TIPOS_CONSTANCIA, required: true }) tipo: string;
  @Prop({ type: SchemaTypes.ObjectId, required: true }) origenId: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Donante', required: true }) donanteId: Types.ObjectId;
  @Prop({ type: SchemaTypes.Mixed, required: true }) donante: { nombre: string; nitCi?: string; tipo: string; direccion?: string };
  @Prop({ required: true }) fechaDonacion: Date;
  @Prop({ type: [DetalleConstancia], default: [] }) detalle: DetalleConstancia[];
  @Prop() formaPago?: string;
  @Prop({ required: true, min: 0 }) valorTotal: number;
  @Prop({ required: true }) valorLiteral: string;
  @Prop() pesoKg?: number;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' }) emitidaPor?: Types.ObjectId;
  @Prop({ default: false }) anulada: boolean;
  @Prop() motivoAnulacion?: string;
}

export type ConstanciaDocument = HydratedDocument<Constancia>;
export const ConstanciaSchema = SchemaFactory.createForClass(Constancia);
ConstanciaSchema.index({ tipo: 1, origenId: 1 }, { unique: true, partialFilterExpression: { anulada: false } });

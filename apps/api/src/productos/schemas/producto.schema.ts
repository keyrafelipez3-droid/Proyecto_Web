import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const UNIDADES = ['kg', 'l', 'unidad', 'paquete'] as const;

@Schema({ collection: 'productos', timestamps: true })
export class Producto {
  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Categoria', required: true })
  categoriaId: Types.ObjectId;

  /** Cuánto pesa una unidad, paquete o litro (kg). Con él se calculan los kilos entregados y perdidos. */
  @Prop({ min: 0 })
  pesoKg?: number;

  /** Valor referencial en Bs por unidad de medida: sirve para la constancia de donación (DS 24051). */
  @Prop({ min: 0 })
  valorBs?: number;

  @Prop({ enum: UNIDADES, required: true })
  unidad: string;

  @Prop({ default: true })
  activo: boolean;
}

export type ProductoDocument = HydratedDocument<Producto>;
export const ProductoSchema = SchemaFactory.createForClass(Producto);
ProductoSchema.index({ categoriaId: 1 });

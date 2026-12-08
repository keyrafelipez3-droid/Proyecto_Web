import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const ESTADOS_COMPRA = ['registrada', 'recibida'] as const;

@Schema({ _id: false })
export class ItemCompra {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Producto', required: true })
  productoId: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  cantidad: number;

  @Prop({ required: true, min: 0 })
  precioUnitario: number;

  @Prop({ required: true, min: 0 })
  subtotal: number;
}

@Schema({ collection: 'compras', timestamps: true })
export class Compra {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Proveedor', required: true })
  proveedorId: Types.ObjectId;

  @Prop({ type: [ItemCompra], default: [] })
  items: ItemCompra[];

  @Prop({ required: true, min: 0 })
  total: number;

  @Prop({ required: true })
  fecha: Date;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Archivo' })
  facturaId?: Types.ObjectId;

  @Prop({ enum: ESTADOS_COMPRA, default: 'registrada' })
  estado: string;

  @Prop({ default: true })
  activo: boolean;

  /** Cuándo y quién recibió la mercadería en bodega (al recibir se crean los lotes con origen "compra"). */
  @Prop()
  fechaRecepcion?: Date;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  recibidoPor?: Types.ObjectId;

  @Prop()
  observacionesRecepcion?: string;
}

export type CompraDocument = HydratedDocument<Compra>;
export const CompraSchema = SchemaFactory.createForClass(Compra);
CompraSchema.index({ proveedorId: 1, fecha: -1 });

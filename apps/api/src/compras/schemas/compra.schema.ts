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

  /** cantidad × precioUnitario (lo calcula el servicio). */
  @Prop({ required: true, min: 0 })
  subtotal: number;
}

/** Tabla 11: compras a proveedores. */
@Schema({ collection: 'compras', timestamps: true })
export class Compra {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Proveedor', required: true })
  proveedorId: Types.ObjectId;

  @Prop({ type: [ItemCompra], default: [] })
  items: ItemCompra[];

  /** Total en Bs. Lo calcula el servicio, no se recibe del cliente. */
  @Prop({ required: true, min: 0 })
  total: number;

  @Prop({ required: true })
  fecha: Date;

  /** Factura del proveedor (id en archivos). */
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Archivo' })
  facturaId?: Types.ObjectId;

  /** recibida cuando se crean sus lotes. */
  @Prop({ enum: ESTADOS_COMPRA, default: 'registrada' })
  estado: string;

  @Prop({ default: true })
  activo: boolean;
}

export type CompraDocument = HydratedDocument<Compra>;
export const CompraSchema = SchemaFactory.createForClass(Compra);

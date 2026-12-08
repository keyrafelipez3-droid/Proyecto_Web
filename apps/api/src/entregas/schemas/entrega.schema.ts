import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

@Schema({ _id: false })
export class ItemEntrega {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Lote', required: true })
  loteId: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Producto', required: true })
  productoId: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  cantidad: number;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Movimiento' })
  movimientoId?: Types.ObjectId;
}

@Schema({ _id: false })
export class Receptor {
  @Prop({ required: true }) nombre: string;
  @Prop() ci?: string;
  @Prop() telefono?: string;
}

@Schema({ collection: 'entregas', timestamps: true })
export class Entrega {
  @Prop({ required: true, unique: true })
  codigo: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Solicitud', required: true })
  solicitudId: Types.ObjectId;

  @Prop({ type: [ItemEntrega], default: [] })
  items: ItemEntrega[];

  @Prop({ required: true })
  fecha: Date;

  @Prop({ type: Receptor, required: true })
  recibidoPor: Receptor;

  @Prop({ min: 0, default: 0 })
  personas: number;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  responsableId?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Archivo' })
  comprobanteId?: Types.ObjectId;

  @Prop()
  observaciones?: string;

  @Prop({ default: true })
  activo: boolean;
}

export type EntregaDocument = HydratedDocument<Entrega>;
export const EntregaSchema = SchemaFactory.createForClass(Entrega);
EntregaSchema.index({ solicitudId: 1 });
// Consulta inversa lote → entregas (trazabilidad y retiro de producto)
EntregaSchema.index({ 'items.loteId': 1 });
EntregaSchema.index({ fecha: -1 });

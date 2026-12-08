import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const ORIGENES_LOTE = ['donacion', 'compra'] as const;

@Schema({ _id: false })
export class OrigenLote {
  @Prop({ enum: ORIGENES_LOTE, required: true })
  tipo: string;

  @Prop({ type: SchemaTypes.ObjectId, required: true })
  id: Types.ObjectId;
}

@Schema({ collection: 'lotes', timestamps: true })
export class Lote {
  @Prop({ type: OrigenLote, required: true })
  origen: OrigenLote;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Producto', required: true })
  productoId: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Ubicacion', required: true })
  ubicacionId: Types.ObjectId;

  @Prop({ required: true, min: 0, immutable: true })
  cantidad: number;

  @Prop({ required: true, min: 0 })
  disponible: number;

  @Prop()
  vencimiento?: Date;

  @Prop({ required: true, unique: true })
  codigo: string;

  @Prop({ default: true })
  activo: boolean;
}

export type LoteDocument = HydratedDocument<Lote>;
export const LoteSchema = SchemaFactory.createForClass(Lote);
LoteSchema.index({ productoId: 1, vencimiento: 1 });
// Consulta inversa donación/compra → lotes
LoteSchema.index({ 'origen.tipo': 1, 'origen.id': 1 });
LoteSchema.index({ ubicacionId: 1 });

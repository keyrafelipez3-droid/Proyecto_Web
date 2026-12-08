import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { TIPOS_FECHA } from '../../common/frio';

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

  /**
   * "vencimiento" (fecha de seguridad: pasada, el alimento no se entrega nunca) o "consumo_preferente"
   * (fecha de calidad: pasada, se puede entregar si el envase está íntegro). FEBA y GFN Policy Atlas.
   */
  @Prop({ enum: TIPOS_FECHA, default: 'vencimiento' })
  tipoFecha: string;

  /** Lote impreso por el fabricante en el envase: con él se ubica el producto si hay un retiro (recall). */
  @Prop({ trim: true })
  loteFabricante?: string;

  /** Temperatura medida al recibir (°C), obligatoria si se guarda refrigerado o congelado. */
  @Prop()
  temperaturaRecepcion?: number;

  /** true mientras un retiro de producto lo bloquea: no se puede entregar, trasladar ni sacar. */
  @Prop({ default: false })
  retenido: boolean;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Retiro' })
  retiroId?: Types.ObjectId;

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
LoteSchema.index({ productoId: 1, loteFabricante: 1 });

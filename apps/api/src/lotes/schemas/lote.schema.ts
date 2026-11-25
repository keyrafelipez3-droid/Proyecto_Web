import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const ORIGENES_LOTE = ['donacion', 'compra'] as const;

@Schema({ _id: false })
export class OrigenLote {
  @Prop({ enum: ORIGENES_LOTE, required: true })
  tipo: string;

  /** Id de la donación o de la compra. */
  @Prop({ type: SchemaTypes.ObjectId, required: true })
  id: Types.ObjectId;
}

/** Tabla 13: lotes de inventario. */
@Schema({ collection: 'lotes', timestamps: true })
export class Lote {
  @Prop({ type: OrigenLote, required: true })
  origen: OrigenLote;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Producto', required: true })
  productoId: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Ubicacion', required: true })
  ubicacionId: Types.ObjectId;

  /** Cantidad inicial. No cambia. */
  @Prop({ required: true, min: 0, immutable: true })
  cantidad: number;

  /** Lo que queda. Nunca negativo. Solo lo cambian los movimientos. */
  @Prop({ required: true, min: 0 })
  disponible: number;

  /** Para "primero en vencer, primero en salir". */
  @Prop()
  vencimiento?: Date;

  /** Ejemplo: L-20261126-001 */
  @Prop({ required: true, unique: true })
  codigo: string;

  @Prop({ default: true })
  activo: boolean;
}

export type LoteDocument = HydratedDocument<Lote>;
export const LoteSchema = SchemaFactory.createForClass(Lote);
LoteSchema.index({ productoId: 1, vencimiento: 1 });

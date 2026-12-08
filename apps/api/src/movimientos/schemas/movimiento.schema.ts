import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const TIPOS_MOVIMIENTO = ['entrada', 'salida', 'traslado', 'ajuste', 'merma'] as const;
export type TipoMovimiento = (typeof TIPOS_MOVIMIENTO)[number];

@Schema({ collection: 'movimientos', timestamps: true })
export class Movimiento {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Lote', required: true })
  loteId: Types.ObjectId;

  @Prop({ enum: TIPOS_MOVIMIENTO, required: true })
  tipo: TipoMovimiento;

  @Prop({ required: true })
  cantidad: number;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Ubicacion' })
  ubicacionOrigenId?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Ubicacion' })
  ubicacionDestinoId?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  responsableId?: Types.ObjectId;

  @Prop()
  motivo?: string;

  @Prop({ default: () => new Date() })
  fecha: Date;
}

export type MovimientoDocument = HydratedDocument<Movimiento>;
export const MovimientoSchema = SchemaFactory.createForClass(Movimiento);
MovimientoSchema.index({ loteId: 1, fecha: 1 });
MovimientoSchema.index({ tipo: 1, fecha: -1 });

export function efectoEnDisponible(tipo: TipoMovimiento, cantidad: number): number {
  switch (tipo) {
    case 'entrada':
      return cantidad;
    case 'salida':
    case 'merma':
      return -cantidad;
    case 'ajuste':
      return cantidad;
    case 'traslado':
      return 0;
  }
}

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const ORIGENES_RETIRO = ['fabricante', 'senasag', 'donante', 'interno'] as const;
export const ESTADOS_RETIRO = ['abierto', 'cerrado'] as const;
export const CIERRES_RETIRO = ['merma', 'liberado'] as const;

@Schema({ _id: false })
export class LoteRetenido {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Lote', required: true }) loteId: Types.ObjectId;
  @Prop() codigo: string;
  @Prop() loteFabricante?: string;
  @Prop() vencimiento?: Date;
  @Prop({ default: 0 }) disponible: number;
  @Prop() ubicacion?: string;
}

@Schema({ _id: false })
export class EntregaAfectada {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Entrega', required: true }) entregaId: Types.ObjectId;
  @Prop() codigo: string;
  @Prop() fecha: Date;
  @Prop({ default: 0 }) cantidad: number;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Organizacion' }) organizacionId?: Types.ObjectId;
  @Prop() beneficiario: string;
  @Prop() contacto?: string;
  @Prop() telefono?: string;
  /** Cuándo se confirmó que la organización recibió el aviso (por teléfono, WhatsApp o en persona) */
  @Prop() avisadaEn?: Date;
  @Prop() avisadaPor?: string;
  @Prop() nota?: string;
}

/**
 * Retiro de producto (recall). GFN, Estándar 5: "distribution tracking capability that supports recall of
 * donated products on demand". Bloquea los lotes en bodega y lista a quién ya se entregó para avisarle.
 */
@Schema({ collection: 'retiros', timestamps: true })
export class Retiro {
  @Prop({ required: true, unique: true }) codigo: string;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Producto', required: true }) productoId: Types.ObjectId;
  @Prop() producto: string;
  @Prop() loteFabricante?: string;
  @Prop() vencimiento?: Date;
  @Prop({ required: true }) motivo: string;
  @Prop({ enum: ORIGENES_RETIRO, required: true }) origenAviso: string;
  @Prop({ enum: ESTADOS_RETIRO, default: 'abierto' }) estado: string;
  @Prop({ type: [LoteRetenido], default: [] }) lotes: LoteRetenido[];
  @Prop({ type: [EntregaAfectada], default: [] }) entregas: EntregaAfectada[];
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' }) responsableId?: Types.ObjectId;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Archivo' }) documentoId?: Types.ObjectId;
  @Prop({ enum: CIERRES_RETIRO }) cierre?: string;
  @Prop() fechaCierre?: Date;
  @Prop() observacionesCierre?: string;
}

export type RetiroDocument = HydratedDocument<Retiro>;
export const RetiroSchema = SchemaFactory.createForClass(Retiro);

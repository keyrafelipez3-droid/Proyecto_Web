import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const PRIORIDADES = ['baja', 'media', 'alta', 'urgente'] as const;
export const ESTADOS_SOLICITUD = ['pendiente', 'aprobada', 'parcial', 'entregada', 'rechazada', 'cancelada'] as const;

@Schema({ _id: false })
export class ProductoSolicitado {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Producto', required: true })
  productoId: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  cantidad: number;

  /** Cuánto ya se entregó (lo actualizan las entregas). */
  @Prop({ default: 0, min: 0 })
  entregado: number;
}

/** Tabla 17: solicitudes de alimentos de organizaciones verificadas o de emergencias activas. */
@Schema({ collection: 'solicitudes', timestamps: true })
export class Solicitud {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Organizacion' })
  organizacionId?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Emergencia' })
  emergenciaId?: Types.ObjectId;

  @Prop({ type: [ProductoSolicitado], default: [] })
  productos: ProductoSolicitado[];

  @Prop({ enum: PRIORIDADES, default: 'media' })
  prioridad: string;

  @Prop({ enum: ESTADOS_SOLICITUD, default: 'pendiente' })
  estado: string;

  /** Fecha para la que se necesitan los alimentos. */
  @Prop()
  fechaRequerida?: Date;

  @Prop()
  observaciones?: string;

  /** Motivo si se rechaza. */
  @Prop()
  motivoRechazo?: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  solicitadoPor?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  revisadoPor?: Types.ObjectId;
}

export type SolicitudDocument = HydratedDocument<Solicitud>;
export const SolicitudSchema = SchemaFactory.createForClass(Solicitud);
SolicitudSchema.index({ estado: 1, prioridad: 1 });

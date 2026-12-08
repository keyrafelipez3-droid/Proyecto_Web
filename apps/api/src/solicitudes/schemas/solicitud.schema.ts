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

  @Prop({ default: 0, min: 0 })
  entregado: number;
}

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

  @Prop()
  fechaRequerida?: Date;

  @Prop()
  observaciones?: string;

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
SolicitudSchema.index({ organizacionId: 1, estado: 1 });
SolicitudSchema.index({ emergenciaId: 1, estado: 1 });

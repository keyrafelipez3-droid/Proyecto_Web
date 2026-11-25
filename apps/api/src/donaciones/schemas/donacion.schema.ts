import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const PUNTOS_RECEPCION = ['bodega', 'recojo', 'acopio'] as const;
export const ESTADOS_DONACION = ['anunciada', 'programada', 'recibida', 'rechazada'] as const;

@Schema({ _id: false })
export class Rechazo {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Producto', required: true })
  productoId: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  cantidad: number;

  @Prop({ required: true })
  motivo: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Archivo' })
  fotoId?: Types.ObjectId;
}

/** Tabla 7: donaciones en especie (recepción). */
@Schema({ collection: 'donaciones', timestamps: true })
export class Donacion {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Donante', required: true })
  donanteId: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Convenio' })
  convenioId?: Types.ObjectId;

  @Prop({ enum: PUNTOS_RECEPCION, required: true })
  punto: string;

  /** Dónde se recibió. */
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Ubicacion', required: true })
  ubicacionId: Types.ObjectId;

  /** Si vino de una colecta (ubicación tipo acopio). */
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Ubicacion' })
  campanaId?: Types.ObjectId;

  @Prop({ required: true })
  fecha: Date;

  /** Pesaje total. */
  @Prop({ min: 0, default: 0 })
  pesoKg: number;

  @Prop({ enum: ESTADOS_DONACION, default: 'anunciada' })
  estado: string;

  /** Quien recibió. */
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  voluntarioId?: Types.ObjectId;

  /** Lo que no entra al inventario. */
  @Prop({ type: [Rechazo], default: [] })
  rechazos: Rechazo[];

  /** Fotos y videos de la recepción. */
  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: 'Archivo' }], default: [] })
  archivos: Types.ObjectId[];

  @Prop()
  observaciones?: string;

  @Prop({ default: true })
  activo: boolean;
}

export type DonacionDocument = HydratedDocument<Donacion>;
export const DonacionSchema = SchemaFactory.createForClass(Donacion);

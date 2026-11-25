import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export const TIPOS_UBICACION = ['bodega', 'zona', 'acopio'] as const;
export const CONSERVACION = ['ambiente', 'refrigerado', 'congelado'] as const;

@Schema({ _id: false })
export class Campana {
  @Prop({ required: true }) nombre: string;
  @Prop() fechaInicio?: Date;
  @Prop() fechaFin?: Date;
  @Prop({ min: 0 }) metaKg?: number;
}

/** Tabla 12: ubicaciones (bodegas, zonas dentro de bodega y centros de acopio de campañas). */
@Schema({ collection: 'ubicaciones', timestamps: true })
export class Ubicacion {
  /** acopio = centro de una campaña. */
  @Prop({ enum: TIPOS_UBICACION, required: true })
  tipo: string;

  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop()
  zona?: string;

  @Prop({ enum: CONSERVACION, default: 'ambiente' })
  conservacion: string;

  /** Solo para acopio. Así se guardan las campañas. */
  @Prop({ type: Campana })
  campana?: Campana;

  @Prop({ default: true })
  activo: boolean;
}

export type UbicacionDocument = HydratedDocument<Ubicacion>;
export const UbicacionSchema = SchemaFactory.createForClass(Ubicacion);

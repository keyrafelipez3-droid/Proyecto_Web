import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Geo } from '../../common/schemas/geo.schema';

export const TIPOS_UBICACION = ['bodega', 'zona', 'acopio'] as const;
export const CONSERVACION = ['ambiente', 'refrigerado', 'congelado'] as const;

@Schema({ _id: false })
export class Campana {
  @Prop({ required: true }) nombre: string;
  @Prop() fechaInicio?: Date;
  @Prop() fechaFin?: Date;
  @Prop({ min: 0 }) metaKg?: number;
}

@Schema({ collection: 'ubicaciones', timestamps: true })
export class Ubicacion {
  @Prop({ enum: TIPOS_UBICACION, required: true })
  tipo: string;

  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop()
  zona?: string;

  @Prop({ enum: CONSERVACION, default: 'ambiente' })
  conservacion: string;

  @Prop({ type: Campana })
  campana?: Campana;

  @Prop({ default: true })
  activo: boolean;

  /** Departamento y, si se marcó, el punto en el mapa de Bolivia */
  @Prop({ type: Geo })
  geo?: Geo;
}

export type UbicacionDocument = HydratedDocument<Ubicacion>;
export const UbicacionSchema = SchemaFactory.createForClass(Ubicacion);

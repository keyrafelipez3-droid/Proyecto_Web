import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { Geo } from '../../common/schemas/geo.schema';

export const TIPOS_ORGANIZACION = ['hogar', 'asilo', 'comedor', 'acogida', 'otro'] as const;
export const ESTADOS_ORGANIZACION = ['pendiente', 'verificada', 'inactiva'] as const;

@Schema({ _id: false })
export class Responsable {
  @Prop() nombre?: string;
  @Prop() telefono?: string;
}

@Schema({ collection: 'organizaciones', timestamps: true })
export class Organizacion {
  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ enum: TIPOS_ORGANIZACION, required: true })
  tipo: string;

  @Prop()
  zona?: string;

  @Prop({ type: Responsable, default: {} })
  responsable?: Responsable;

  @Prop({ min: 0, default: 0 })
  personasAtendidas: number;

  @Prop({ enum: ESTADOS_ORGANIZACION, default: 'pendiente' })
  estado: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  usuarioId?: Types.ObjectId;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Archivo' })
  documentoId?: Types.ObjectId;

  /** Departamento y, si se marcó, el punto en el mapa de Bolivia */
  @Prop({ type: Geo })
  geo?: Geo;
}

export type OrganizacionDocument = HydratedDocument<Organizacion>;
export const OrganizacionSchema = SchemaFactory.createForClass(Organizacion);
// Una cuenta de usuario se vincula a lo más con una organización (relación 1 a 1).
OrganizacionSchema.index({ usuarioId: 1 }, { unique: true, partialFilterExpression: { usuarioId: { $type: 'objectId' } } });
OrganizacionSchema.index({ estado: 1 });

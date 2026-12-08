import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { Contacto } from '../../common/schemas/contacto.schema';
import { Geo } from '../../common/schemas/geo.schema';

export const TIPOS_DONANTE = ['empresa', 'institucion', 'persona'] as const;

@Schema({ collection: 'donantes', timestamps: true })
export class Donante {
  @Prop({ enum: TIPOS_DONANTE, required: true })
  tipo: string;

  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ trim: true })
  nitCi?: string;

  @Prop({ type: Contacto, default: {} })
  contacto?: Contacto;

  @Prop()
  direccion?: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  usuarioId?: Types.ObjectId;

  @Prop({ default: true })
  activo: boolean;

  /** Departamento y, si se marcó, el punto en el mapa de Bolivia */
  @Prop({ type: Geo })
  geo?: Geo;
}

export type DonanteDocument = HydratedDocument<Donante>;
export const DonanteSchema = SchemaFactory.createForClass(Donante);

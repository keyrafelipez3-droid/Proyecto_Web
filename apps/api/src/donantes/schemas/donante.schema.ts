import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { Contacto } from '../../common/schemas/contacto.schema';

export const TIPOS_DONANTE = ['empresa', 'institucion', 'persona'] as const;

/** Tabla 4: donantes. */
@Schema({ collection: 'donantes', timestamps: true })
export class Donante {
  @Prop({ enum: TIPOS_DONANTE, required: true })
  tipo: string;

  @Prop({ required: true, trim: true })
  nombre: string;

  /** NIT para empresas e instituciones, CI para personas. */
  @Prop({ trim: true })
  nitCi?: string;

  @Prop({ type: Contacto, default: {} })
  contacto?: Contacto;

  @Prop()
  direccion?: string;

  /** Si el donante usa la app. */
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  usuarioId?: Types.ObjectId;

  @Prop({ default: true })
  activo: boolean;
}

export type DonanteDocument = HydratedDocument<Donante>;
export const DonanteSchema = SchemaFactory.createForClass(Donante);

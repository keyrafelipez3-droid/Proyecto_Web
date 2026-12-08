import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { Geo } from '../../common/schemas/geo.schema';

export const ESTADOS_USUARIO = ['pendiente', 'activo', 'inactivo'] as const;

@Schema({ collection: 'usuarios', timestamps: true })
export class Usuario {
  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true, select: false })
  password: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Rol', required: true })
  rolId: Types.ObjectId;

  @Prop({ enum: ESTADOS_USUARIO, default: 'activo' })
  estado: string;

  @Prop()
  fechaConsentimiento?: Date;

  @Prop()
  terminosVersion?: string;

  @Prop()
  fechaTerminos?: Date;

  /** Aceptó aparecer en la página pública de quienes ayudan (se puede quitar cuando quiera) */
  @Prop({ default: false })
  reconocimientoPublico?: boolean;

  @Prop()
  fechaReconocimiento?: Date;

  /** Departamento y, si se marcó, el punto en el mapa de Bolivia */
  @Prop({ type: Geo })
  geo?: Geo;
}

export type UsuarioDocument = HydratedDocument<Usuario>;
export const UsuarioSchema = SchemaFactory.createForClass(Usuario);

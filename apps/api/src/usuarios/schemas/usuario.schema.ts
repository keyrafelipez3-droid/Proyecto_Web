import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const ESTADOS_USUARIO = ['pendiente', 'activo', 'inactivo'] as const;

/** Tabla 1: usuarios. */
@Schema({ collection: 'usuarios', timestamps: true })
export class Usuario {
  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  /** Hash bcrypt. select: false para que nunca salga en las respuestas. */
  @Prop({ required: true, select: false })
  password: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Rol', required: true })
  rolId: Types.ObjectId;

  /** Donantes y organizaciones que se registran solos quedan pendiente. */
  @Prop({ enum: ESTADOS_USUARIO, default: 'activo' })
  estado: string;

  /** Cuándo aceptó el aviso de privacidad (registro público). */
  @Prop()
  fechaConsentimiento?: Date;
}

export type UsuarioDocument = HydratedDocument<Usuario>;
export const UsuarioSchema = SchemaFactory.createForClass(Usuario);

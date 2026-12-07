import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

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
}

export type UsuarioDocument = HydratedDocument<Usuario>;
export const UsuarioSchema = SchemaFactory.createForClass(Usuario);

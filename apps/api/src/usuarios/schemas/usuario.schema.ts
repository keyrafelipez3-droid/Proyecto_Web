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

  /** Foto de perfil: enlace https (Cloudinary o una imagen pública). Vacío = iniciales. */
  @Prop({ trim: true, maxlength: 600 })
  foto?: string;

  /** Departamento y, si se marcó, el punto en el mapa de Bolivia */
  @Prop({ type: Geo })
  geo?: Geo;

  /** Recuperar contraseña: se guarda solo el hash SHA-256 del enlace de un solo uso y cuándo vence. */
  @Prop({ select: false })
  resetHash?: string;

  @Prop({ select: false })
  resetVence?: Date;

  /** Verificación en dos pasos (aplicación de autenticación). El secreto nunca sale de la API salvo al activarla. */
  @Prop({ select: false })
  totpSecreto?: string;

  @Prop({ select: false })
  totpPendiente?: string;

  @Prop({ default: false })
  totpActivo: boolean;
}

export type UsuarioDocument = HydratedDocument<Usuario>;
export const UsuarioSchema = SchemaFactory.createForClass(Usuario);

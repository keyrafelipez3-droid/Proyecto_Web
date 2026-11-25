import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const TIPOS_ORGANIZACION = ['hogar', 'asilo', 'comedor', 'acogida', 'otro'] as const;
export const ESTADOS_ORGANIZACION = ['pendiente', 'verificada', 'inactiva'] as const;

@Schema({ _id: false })
export class Responsable {
  @Prop() nombre?: string;
  @Prop() telefono?: string;
}

/** Tabla 15: organizaciones beneficiarias. Solo "verificada" puede pedir alimentos. */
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

  /** Cuenta con la que entra a la app (opcional). */
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' })
  usuarioId?: Types.ObjectId;
}

export type OrganizacionDocument = HydratedDocument<Organizacion>;
export const OrganizacionSchema = SchemaFactory.createForClass(Organizacion);

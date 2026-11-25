import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export const TIPOS_EMERGENCIA = ['inundacion', 'incendio', 'sequia', 'crisis', 'otra'] as const;
export const ESTADOS_EMERGENCIA = ['activa', 'cerrada'] as const;

@Schema({ _id: false })
export class Autoridad {
  @Prop() nombre?: string;
  @Prop() cargo?: string;
  @Prop() telefono?: string;
}

/** Tabla 16: emergencias (atención a desastres). */
@Schema({ collection: 'emergencias', timestamps: true })
export class Emergencia {
  @Prop({ enum: TIPOS_EMERGENCIA, required: true })
  tipo: string;

  @Prop({ required: true })
  zona: string;

  @Prop({ required: true })
  fecha: Date;

  /** Personas afectadas. */
  @Prop({ min: 0, default: 0 })
  afectados: number;

  /** Alcaldía, Defensa Civil o junta vecinal. */
  @Prop({ type: Autoridad, default: {} })
  autoridad?: Autoridad;

  @Prop({ enum: ESTADOS_EMERGENCIA, default: 'activa' })
  estado: string;
}

export type EmergenciaDocument = HydratedDocument<Emergencia>;
export const EmergenciaSchema = SchemaFactory.createForClass(Emergencia);

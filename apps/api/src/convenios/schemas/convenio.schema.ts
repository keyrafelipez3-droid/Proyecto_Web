import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const FRECUENCIAS = ['semanal', 'quincenal', 'mensual', 'eventual'] as const;
export const ESTADOS_CONVENIO = ['vigente', 'reemplazado', 'vencido'] as const;

@Schema({ _id: false })
export class ProductoConvenio {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Producto', required: true })
  productoId: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  cantidad: number;
}

@Schema({ _id: false })
export class Vigencia {
  @Prop({ required: true }) desde: Date;
  @Prop({ required: true }) hasta: Date;
}

/** Tabla 5: convenios con donantes. Cada cambio crea una versión nueva. */
@Schema({ collection: 'convenios', timestamps: true })
export class Convenio {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Donante', required: true })
  donanteId: Types.ObjectId;

  @Prop({ default: 1, min: 1 })
  version: number;

  /** Id del convenio original (la versión 1); agrupa todas las versiones. */
  @Prop({ type: SchemaTypes.ObjectId })
  convenioOrigenId?: Types.ObjectId;

  @Prop({ type: [ProductoConvenio], default: [] })
  productos: ProductoConvenio[];

  @Prop({ enum: FRECUENCIAS, required: true })
  frecuencia: string;

  @Prop({ type: Vigencia, required: true })
  vigencia: Vigencia;

  @Prop()
  condiciones?: string;

  /** PDF firmado (id en archivos). */
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Archivo' })
  archivoId?: Types.ObjectId;

  @Prop({ enum: ESTADOS_CONVENIO, default: 'vigente' })
  estado: string;

  @Prop({ default: true })
  activo: boolean;
}

export type ConvenioDocument = HydratedDocument<Convenio>;
export const ConvenioSchema = SchemaFactory.createForClass(Convenio);

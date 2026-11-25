import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';

export const UNIDADES = ['kg', 'l', 'unidad', 'paquete'] as const;

/** Tabla 9: productos. */
@Schema({ collection: 'productos', timestamps: true })
export class Producto {
  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ type: SchemaTypes.ObjectId, ref: 'Categoria', required: true })
  categoriaId: Types.ObjectId;

  @Prop({ enum: UNIDADES, required: true })
  unidad: string;

  @Prop({ default: true })
  activo: boolean;
}

export type ProductoDocument = HydratedDocument<Producto>;
export const ProductoSchema = SchemaFactory.createForClass(Producto);

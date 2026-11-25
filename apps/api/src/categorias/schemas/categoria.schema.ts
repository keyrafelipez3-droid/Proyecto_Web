import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/** Tabla 8: categorías de productos. */
@Schema({ collection: 'categorias', timestamps: true })
export class Categoria {
  @Prop({ required: true, unique: true, trim: true })
  nombre: string;

  @Prop({ default: false })
  requiereFrio: boolean;

  @Prop({ default: true })
  activo: boolean;
}

export type CategoriaDocument = HydratedDocument<Categoria>;
export const CategoriaSchema = SchemaFactory.createForClass(Categoria);

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ collection: 'categorias', timestamps: true })
export class Categoria {
  @Prop({ required: true, unique: true, trim: true })
  nombre: string;

  @Prop({ default: false })
  requiereFrio: boolean;

  /** kg de CO2 equivalente que se evitan por cada kg rescatado (si falta, 2,5: FAO 2013). */
  @Prop({ min: 0 })
  factorCo2?: number;

  @Prop({ default: true })
  activo: boolean;
}

export type CategoriaDocument = HydratedDocument<Categoria>;
export const CategoriaSchema = SchemaFactory.createForClass(Categoria);

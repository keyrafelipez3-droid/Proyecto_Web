import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { Contacto } from '../../common/schemas/contacto.schema';

@Schema({ collection: 'proveedores', timestamps: true })
export class Proveedor {
  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ trim: true })
  nit?: string;

  @Prop({ type: Contacto, default: {} })
  contacto?: Contacto;

  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: 'Producto' }], default: [] })
  productos: Types.ObjectId[];

  @Prop({ default: true })
  activo: boolean;
}

export type ProveedorDocument = HydratedDocument<Proveedor>;
export const ProveedorSchema = SchemaFactory.createForClass(Proveedor);

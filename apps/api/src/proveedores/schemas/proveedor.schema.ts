import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTypes, Types } from 'mongoose';
import { Contacto } from '../../common/schemas/contacto.schema';

/** Tabla 10: proveedores (a quienes se compra con el dinero de los aportes). */
@Schema({ collection: 'proveedores', timestamps: true })
export class Proveedor {
  @Prop({ required: true, trim: true })
  nombre: string;

  @Prop({ trim: true })
  nit?: string;

  @Prop({ type: Contacto, default: {} })
  contacto?: Contacto;

  /** Productos que ofrece (opcional). */
  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: 'Producto' }], default: [] })
  productos: Types.ObjectId[];

  @Prop({ default: true })
  activo: boolean;
}

export type ProveedorDocument = HydratedDocument<Proveedor>;
export const ProveedorSchema = SchemaFactory.createForClass(Proveedor);

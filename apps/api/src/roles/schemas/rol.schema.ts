import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { ROLES, RolNombre } from '../../common/auth/roles';

/** Tabla 2: roles. */
@Schema({ collection: 'roles', timestamps: true })
export class Rol {
  @Prop({ enum: ROLES, required: true, unique: true })
  nombre: RolNombre;

  /** Ejemplo: ['donantes:leer', 'donantes:escribir'] */
  @Prop({ type: [String], default: [] })
  permisos: string[];

  @Prop({ default: true })
  activo: boolean;
}

export type RolDocument = HydratedDocument<Rol>;
export const RolSchema = SchemaFactory.createForClass(Rol);

/** Permisos por defecto que carga el seed. */
export const PERMISOS_POR_ROL: Record<RolNombre, string[]> = {
  administrador: ['*'],
  coordinador: [
    'donantes:leer', 'donantes:escribir', 'convenios:leer', 'convenios:escribir',
    'aportes:leer', 'aportes:escribir', 'proveedores:leer', 'proveedores:escribir',
    'compras:leer', 'compras:escribir', 'inventario:leer', 'inventario:escribir',
    'organizaciones:leer', 'organizaciones:escribir', 'emergencias:leer', 'emergencias:escribir',
    'bitacora:leer', 'archivos:escribir',
  ],
  voluntario: [
    'donaciones:leer', 'donaciones:escribir', 'inventario:leer', 'movimientos:escribir',
    'archivos:escribir',
  ],
  donante: ['donaciones:leer', 'aportes:leer', 'convenios:leer'],
  organizacion: ['solicitudes:leer', 'solicitudes:escribir', 'entregas:leer'],
};

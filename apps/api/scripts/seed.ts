/**
 * npm run seed
 * Crea los 5 roles, un usuario de prueba por rol y datos de ejemplo
 * (categorías, productos, ubicaciones, donantes, proveedor, organización y emergencia).
 * Se puede correr varias veces: no duplica lo que ya existe.
 *
 * USUARIOS DE PRUEBA (solo desarrollo):
 *   admin@bab.bo         Admin123!
 *   coordinador@bab.bo   Coord123!
 *   voluntario@bab.bo    Volun123!
 *   donante@bab.bo       Donan123!
 *   organizacion@bab.bo  Organ123!
 */
import 'reflect-metadata';
import { INestApplicationContext, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { AppModule } from '../src/app.module';
import { RolesService } from '../src/roles/roles.service';

export const USUARIOS_PRUEBA = [
  { nombre: 'Administrador BAB', email: 'admin@bab.bo', password: 'Admin123!', rol: 'administrador' },
  { nombre: 'Carla Coordinadora', email: 'coordinador@bab.bo', password: 'Coord123!', rol: 'coordinador' },
  { nombre: 'Víctor Voluntario', email: 'voluntario@bab.bo', password: 'Volun123!', rol: 'voluntario' },
  { nombre: 'Diego Donante', email: 'donante@bab.bo', password: 'Donan123!', rol: 'donante' },
  { nombre: 'Olga Organización', email: 'organizacion@bab.bo', password: 'Organ123!', rol: 'organizacion' },
] as const;

export async function sembrar(app: INestApplicationContext) {
  const log = new Logger('Seed');
  const db = app.get<Connection>(getConnectionToken());
  const ahora = new Date();
  const conFechas = <T extends object>(o: T) => ({ ...o, createdAt: ahora, updatedAt: ahora });

  /** Inserta si no existe un documento con el filtro dado. Devuelve el _id. */
  const asegurar = async (coleccion: string, filtro: object, doc: object): Promise<Types.ObjectId> => {
    const existente = await db.collection(coleccion).findOne(filtro);
    if (existente) return existente._id as Types.ObjectId;
    const r = await db.collection(coleccion).insertOne(conFechas({ ...filtro, ...doc }));
    return r.insertedId as Types.ObjectId;
  };

  // 1. Roles
  await app.get(RolesService).asegurarRoles();
  const roles = await db.collection('roles').find().toArray();
  const rolId = (nombre: string) => roles.find((r) => r.nombre === nombre)!._id;
  log.log(`Roles: ${roles.map((r) => r.nombre).join(', ')}`);

  // 2. Usuarios de prueba (uno por rol)
  for (const u of USUARIOS_PRUEBA) {
    await asegurar('usuarios', { email: u.email }, {
      nombre: u.nombre,
      password: await bcrypt.hash(u.password, 10),
      rolId: rolId(u.rol),
      estado: 'activo',
    });
  }
  log.log(`Usuarios de prueba: ${USUARIOS_PRUEBA.map((u) => u.email).join(', ')}`);

  // 3. Inventario: categorías, productos y ubicaciones
  const cat = {
    granos: await asegurar('categorias', { nombre: 'Granos y cereales' }, { requiereFrio: false, activo: true }),
    lacteos: await asegurar('categorias', { nombre: 'Lácteos' }, { requiereFrio: true, activo: true }),
    aceites: await asegurar('categorias', { nombre: 'Aceites' }, { requiereFrio: false, activo: true }),
    enlatados: await asegurar('categorias', { nombre: 'Enlatados' }, { requiereFrio: false, activo: true }),
    frescos: await asegurar('categorias', { nombre: 'Frutas y verduras' }, { requiereFrio: true, activo: true }),
  };
  const productos: [string, Types.ObjectId, string][] = [
    ['Arroz', cat.granos, 'kg'],
    ['Fideo', cat.granos, 'paquete'],
    ['Harina de trigo', cat.granos, 'kg'],
    ['Azúcar', cat.granos, 'kg'],
    ['Leche entera', cat.lacteos, 'l'],
    ['Yogur', cat.lacteos, 'l'],
    ['Aceite vegetal', cat.aceites, 'l'],
    ['Atún en lata', cat.enlatados, 'unidad'],
    ['Sardina en lata', cat.enlatados, 'unidad'],
    ['Manzana', cat.frescos, 'kg'],
    ['Papa', cat.frescos, 'kg'],
  ];
  for (const [nombre, categoriaId, unidad] of productos) {
    await asegurar('productos', { nombre }, { categoriaId, unidad, activo: true });
  }
  await asegurar('ubicaciones', { nombre: 'Bodega Central' }, { tipo: 'bodega', zona: 'Cercado', conservacion: 'ambiente', activo: true });
  await asegurar('ubicaciones', { nombre: 'Cámara fría' }, { tipo: 'zona', zona: 'Cercado', conservacion: 'refrigerado', activo: true });
  await asegurar('ubicaciones', { nombre: 'Bodega Quillacollo' }, { tipo: 'bodega', zona: 'Quillacollo', conservacion: 'ambiente', activo: true });
  await asegurar('ubicaciones', { nombre: 'Acopio Plaza 14 de Septiembre' }, {
    tipo: 'acopio',
    zona: 'Centro',
    conservacion: 'ambiente',
    campana: { nombre: 'Navidad Solidaria 2026', fechaInicio: new Date('2026-12-01'), fechaFin: new Date('2026-12-20'), metaKg: 2000 },
    activo: true,
  });
  log.log(`Inventario: ${Object.keys(cat).length} categorías, ${productos.length} productos, 4 ubicaciones`);

  // 4. Donantes (uno de cada tipo), proveedor, organización y emergencia
  await asegurar('donantes', { nombre: 'Supermercado El Ahorro S.R.L.' }, {
    tipo: 'empresa', nitCi: '1020304025', direccion: 'Av. América #123',
    contacto: { nombre: 'María Quispe', telefono: '70012345', email: 'rse@elahorro.bo' }, activo: true,
  });
  await asegurar('donantes', { nombre: 'Universidad Mayor de San Simón' }, {
    tipo: 'institucion', nitCi: '1000200030', direccion: 'Av. Ballivián',
    contacto: { nombre: 'Lic. Pablo Rojas', telefono: '4441234' }, activo: true,
  });
  await asegurar('donantes', { nombre: 'Diego Donante' }, {
    tipo: 'persona', nitCi: '7654321 CB', contacto: { telefono: '76543210' }, activo: true,
  });
  await asegurar('proveedores', { nombre: 'Distribuidora Valle Alto' }, {
    nit: '4455667018', contacto: { nombre: 'Rubén Flores', telefono: '72233445' }, productos: [], activo: true,
  });
  await asegurar('organizaciones', { nombre: 'Hogar San José' }, {
    tipo: 'hogar', zona: 'Zona Sur', responsable: { nombre: 'Hna. Rosa Choque', telefono: '71234567' },
    personasAtendidas: 45, estado: 'verificada',
  });
  await asegurar('organizaciones', { nombre: 'Comedor Popular Villa Pagador' }, {
    tipo: 'comedor', zona: 'Villa Pagador', responsable: { nombre: 'Juana Mamani', telefono: '79876543' },
    personasAtendidas: 120, estado: 'pendiente',
  });
  await asegurar('emergencias', { zona: 'Sacaba - Distrito 3', tipo: 'inundacion' }, {
    fecha: new Date('2026-11-20'), afectados: 350,
    autoridad: { nombre: 'Juan Pérez', cargo: 'Defensa Civil Sacaba', telefono: '72000000' }, estado: 'activa',
  });
  const usuarioDonante = await db.collection('usuarios').findOne({ email: 'donante@bab.bo' });
  await db
    .collection('donantes')
    .updateOne({ nombre: 'Diego Donante', usuarioId: { $exists: false } }, { $set: { usuarioId: usuarioDonante?._id } });
  const usuarioOrg = await db.collection('usuarios').findOne({ email: 'organizacion@bab.bo' });
  await db
    .collection('organizaciones')
    .updateOne({ nombre: 'Hogar San José', usuarioId: { $exists: false } }, { $set: { usuarioId: usuarioOrg?._id } });
  log.log('Datos de ejemplo listos (3 donantes, 1 proveedor, 2 organizaciones, 1 emergencia)');
}

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn', 'log'] });
  try {
    await sembrar(app);
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

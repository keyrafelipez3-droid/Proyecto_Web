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

  const asegurar = async (coleccion: string, filtro: object, doc: object): Promise<Types.ObjectId> => {
    const existente = await db.collection(coleccion).findOne(filtro);
    if (existente) return existente._id as Types.ObjectId;
    const r = await db.collection(coleccion).insertOne(conFechas({ ...filtro, ...doc }));
    return r.insertedId as Types.ObjectId;
  };

  await app.get(RolesService).asegurarRoles();
  const roles = await db.collection('roles').find().toArray();
  const rolId = (nombre: string) => roles.find((r) => r.nombre === nombre)!._id;
  log.log(`Roles: ${roles.map((r) => r.nombre).join(', ')}`);

  for (const u of USUARIOS_PRUEBA) {
    await asegurar('usuarios', { email: u.email }, {
      nombre: u.nombre,
      password: await bcrypt.hash(u.password, 10),
      rolId: rolId(u.rol),
      estado: 'activo',
    });
  }
  log.log(`Usuarios de prueba: ${USUARIOS_PRUEBA.map((u) => u.email).join(', ')}`);

  const cat = {
    granos: await asegurar('categorias', { nombre: 'Granos y cereales' }, { requiereFrio: false, activo: true }),
    lacteos: await asegurar('categorias', { nombre: 'Lácteos' }, { requiereFrio: true, activo: true }),
    aceites: await asegurar('categorias', { nombre: 'Aceites' }, { requiereFrio: false, activo: true }),
    enlatados: await asegurar('categorias', { nombre: 'Enlatados' }, { requiereFrio: false, activo: true }),
    frescos: await asegurar('categorias', { nombre: 'Frutas y verduras' }, { requiereFrio: true, activo: true }),
  };
  // [nombre, categoría, unidad, peso de una unidad en kg, valor referencial de ejemplo en Bs]
  const productos: [string, Types.ObjectId, string, number, number][] = [
    ['Arroz', cat.granos, 'kg', 1, 8],
    ['Fideo', cat.granos, 'paquete', 0.4, 5],
    ['Harina de trigo', cat.granos, 'kg', 1, 7],
    ['Azúcar', cat.granos, 'kg', 1, 7],
    ['Leche entera', cat.lacteos, 'l', 1.03, 7],
    ['Yogur', cat.lacteos, 'l', 1.05, 12],
    ['Aceite vegetal', cat.aceites, 'l', 0.92, 14],
    ['Atún en lata', cat.enlatados, 'unidad', 0.17, 12],
    ['Sardina en lata', cat.enlatados, 'unidad', 0.425, 9],
    ['Manzana', cat.frescos, 'kg', 1, 12],
    ['Papa', cat.frescos, 'kg', 1, 5],
  ];
  for (const [nombre, categoriaId, unidad, pesoKg, valorBs] of productos) {
    await asegurar('productos', { nombre }, { categoriaId, unidad, pesoKg, valorBs, activo: true });
    // Productos creados antes de que existieran el peso y el valor: se completan sin pisar lo que ya tengan
    await db.collection('productos').updateOne({ nombre, pesoKg: { $exists: false } }, { $set: { pesoKg } });
    await db.collection('productos').updateOne({ nombre, valorBs: { $exists: false } }, { $set: { valorBs } });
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

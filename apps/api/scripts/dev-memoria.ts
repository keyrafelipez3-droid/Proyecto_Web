/**
 * npm run start:memoria
 * Levanta la API con una base MongoDB en memoria (con réplica, para que funcionen las transacciones)
 * y la llena con el seed. Sirve para probar o para la demo SIN internet ni Atlas.
 * Los datos se pierden al cerrar.
 */
import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

async function main() {
  const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  process.env.MONGODB_URI = replSet.getUri('bab_demo');
  Logger.log(`MongoDB en memoria listo: ${process.env.MONGODB_URI} (puedes abrirlo con Compass)`, 'Memoria');

  // Se importan después de fijar MONGODB_URI.
  const { crearApp } = await import('../src/main');
  const { sembrar } = await import('./seed');
  const app = await crearApp();
  await sembrar(app);
  const port = Number(process.env.PORT) || 3001;
  await app.listen(port, '0.0.0.0');
  Logger.log(`API (memoria) en http://localhost:${port}/api · Swagger: http://localhost:${port}/docs`, 'Memoria');

  const cerrar = async () => {
    await app.close();
    await replSet.stop();
    process.exit(0);
  };
  process.on('SIGINT', cerrar);
  process.on('SIGTERM', cerrar);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

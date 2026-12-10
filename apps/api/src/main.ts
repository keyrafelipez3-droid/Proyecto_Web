import 'reflect-metadata';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { mkdirSync } from 'fs';
import { AppModule } from './app.module';
import { CARPETA_UPLOADS } from './archivos/archivos.service';
import { MAX_VIDEO } from './archivos/archivos.reglas';
import { MongoExcepcionFilter } from './common/filtros/mongo-excepcion.filter';
import { contexto } from './common/contexto';

export async function crearApp(): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    // En Render la API está detrás de proxies: sin trustProxy todas las peticiones llegan con la IP
    // del proxy y el límite de peticiones se comparte entre todos los usuarios.
    // TRUST_PROXY_HOPS = cuántos proxies de confianza hay delante (0 = ninguno, en local).
    new FastifyAdapter({ bodyLimit: 2 * 1024 * 1024, trustProxy: (Number(process.env.TRUST_PROXY_HOPS) || false) as boolean }),
  );

  app.setGlobalPrefix('api');

  // La IP de cada petición queda disponible para la bitácora sin pasarla por todas las funciones.
  app
    .getHttpAdapter()
    .getInstance()
    .addHook('onRequest', (req: { ip: string }, _res: unknown, done: () => void) => {
      contexto.enterWith({ ip: req.ip });
      done();
    });

  const origenes = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:8081')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  // @fastify/cors solo permite GET, HEAD y POST si no se le dice otra cosa: sin esto el navegador
  // bloquea editar (PATCH) y desactivar (DELETE) desde la web publicada.
  app.enableCors({ origin: origenes, credentials: true, methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'] });

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidUnknownValues: false }),
  );
  // Duplicados (índice único) → 409 y datos inválidos para el esquema → 400, en lugar de un 500.
  app.useGlobalFilters(new MongoExcepcionFilter());

  await app.register(helmet as any, { contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } });
  await app.register(rateLimit as any, {
    max: Number(process.env.RATE_LIMIT_MAX) || 300,
    timeWindow: '1 minute',
    errorResponseBuilder: () => ({ statusCode: 429, error: 'Too Many Requests', message: 'Demasiadas peticiones. Espera un minuto e inténtalo de nuevo.' }),
  });

  await app.register(multipart as any, { limits: { fileSize: MAX_VIDEO, files: 1 } });

  mkdirSync(CARPETA_UPLOADS, { recursive: true });
  await app.register(fastifyStatic as any, { root: CARPETA_UPLOADS, prefix: '/uploads/', decorateReply: false });

  const config = new DocumentBuilder()
    .setTitle('API Banco de Alimentos de Bolivia')
    .setDescription(
      'Trazabilidad de donaciones. Para probar: POST /api/auth/login, copia access_token y pulsa "Authorize".',
    )
    .setVersion('0.4.4')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config), {
    swaggerOptions: { persistAuthorization: true },
  });

  return app;
}

async function bootstrap() {
  const app = await crearApp();
  const port = Number(process.env.PORT) || 3001;
  await app.listen(port, '0.0.0.0');
  Logger.log(`API lista en http://localhost:${port}/api  ·  Swagger: http://localhost:${port}/docs`, 'Bootstrap');
}

if (require.main === module) {
  bootstrap();
}

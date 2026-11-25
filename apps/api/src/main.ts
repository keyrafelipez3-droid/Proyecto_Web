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

export async function crearApp(): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ bodyLimit: 2 * 1024 * 1024 }),
  );

  app.setGlobalPrefix('api');

  const origenes = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:8081')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({ origin: origenes, credentials: true });

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidUnknownValues: false }),
  );

  // Cabeceras de seguridad. La CSP se desactiva porque Swagger UI usa scripts en línea;
  // cross-origin permite que la web muestre las fotos servidas por la API.
  await app.register(helmet as any, { contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } });
  // Límite general de peticiones por IP (el login tiene uno más estricto en su controlador).
  await app.register(rateLimit as any, {
    max: Number(process.env.RATE_LIMIT_MAX) || 300,
    timeWindow: '1 minute',
    errorResponseBuilder: () => ({ statusCode: 429, error: 'Too Many Requests', message: 'Demasiadas peticiones. Espera un minuto e inténtalo de nuevo.' }),
  });

  await app.register(multipart as any, { limits: { fileSize: MAX_VIDEO, files: 1 } });

  // Archivos guardados en disco cuando Cloudinary no está configurado (modo desarrollo).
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

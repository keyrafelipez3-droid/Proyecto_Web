import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Connection } from 'mongoose';

/** Chequeo de salud para el servidor de publicación (Render) y para monitoreo. Público. */
@ApiTags('salud')
@Controller('salud')
export class SaludController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  @ApiOperation({ summary: 'Estado de la API y de la conexión a MongoDB' })
  salud() {
    const conectada = this.connection.readyState === 1;
    return {
      estado: conectada ? 'ok' : 'sin base de datos',
      baseDeDatos: conectada,
      version: process.env.npm_package_version ?? '0.1.0',
      hora: new Date().toISOString(),
    };
  }
}

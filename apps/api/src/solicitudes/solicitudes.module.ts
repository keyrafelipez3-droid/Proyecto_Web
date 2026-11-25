import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Solicitud, SolicitudSchema } from './schemas/solicitud.schema';
import { SolicitudesService } from './solicitudes.service';
import { SolicitudesController } from './solicitudes.controller';

/** Tabla 17: solicitudes de organizaciones y emergencias. */
@Module({
  imports: [MongooseModule.forFeature([{ name: Solicitud.name, schema: SolicitudSchema }])],
  controllers: [SolicitudesController],
  providers: [SolicitudesService],
  exports: [SolicitudesService, MongooseModule],
})
export class SolicitudesModule {}

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Ubicacion, UbicacionSchema } from './schemas/ubicacion.schema';
import { UbicacionesService } from './ubicaciones.service';
import { UbicacionesController } from './ubicaciones.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Ubicacion.name, schema: UbicacionSchema }])],
  controllers: [UbicacionesController],
  providers: [UbicacionesService],
  exports: [UbicacionesService, MongooseModule],
})
export class UbicacionesModule {}

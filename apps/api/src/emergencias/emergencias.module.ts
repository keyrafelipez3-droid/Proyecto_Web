import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Emergencia, EmergenciaSchema } from './schemas/emergencia.schema';
import { EmergenciasService } from './emergencias.service';
import { EmergenciasController } from './emergencias.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Emergencia.name, schema: EmergenciaSchema }])],
  controllers: [EmergenciasController],
  providers: [EmergenciasService],
  exports: [EmergenciasService, MongooseModule],
})
export class EmergenciasModule {}

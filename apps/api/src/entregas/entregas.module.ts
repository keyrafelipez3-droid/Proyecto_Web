import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Entrega, EntregaSchema } from './schemas/entrega.schema';
import { EntregasService } from './entregas.service';
import { EntregasController } from './entregas.controller';
import { LotesModule } from '../lotes/lotes.module';
import { SolicitudesModule } from '../solicitudes/solicitudes.module';

/** Tabla 18: entregas. Usa los modelos de lotes, movimientos y solicitudes. */
@Module({
  imports: [LotesModule, SolicitudesModule, MongooseModule.forFeature([{ name: Entrega.name, schema: EntregaSchema }])],
  controllers: [EntregasController],
  providers: [EntregasService],
})
export class EntregasModule {}

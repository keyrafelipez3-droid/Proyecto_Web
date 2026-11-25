import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Lote, LoteSchema } from './schemas/lote.schema';
import { Movimiento, MovimientoSchema } from '../movimientos/schemas/movimiento.schema';
import { LotesService } from './lotes.service';
import { LotesController } from './lotes.controller';

/** Registra Lote y Movimiento: al crear un lote se crea su movimiento de entrada. */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Lote.name, schema: LoteSchema },
      { name: Movimiento.name, schema: MovimientoSchema },
    ]),
  ],
  controllers: [LotesController],
  providers: [LotesService],
  exports: [LotesService, MongooseModule],
})
export class LotesModule {}

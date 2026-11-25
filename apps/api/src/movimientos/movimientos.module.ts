import { Module } from '@nestjs/common';
import { LotesModule } from '../lotes/lotes.module';
import { MovimientosService } from './movimientos.service';
import { MovimientosController } from './movimientos.controller';

/** Usa los modelos Lote y Movimiento que registra LotesModule. */
@Module({
  imports: [LotesModule],
  controllers: [MovimientosController],
  providers: [MovimientosService],
  exports: [MovimientosService],
})
export class MovimientosModule {}

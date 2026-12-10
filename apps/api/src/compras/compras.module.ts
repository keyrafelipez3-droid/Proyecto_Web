import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Compra, CompraSchema } from './schemas/compra.schema';
import { ComprasService } from './compras.service';
import { ComprasController } from './compras.controller';
import { AportesModule } from '../aportes/aportes.module';
import { LotesModule } from '../lotes/lotes.module';

@Module({
  imports: [AportesModule, LotesModule, MongooseModule.forFeature([{ name: Compra.name, schema: CompraSchema }])],
  controllers: [ComprasController],
  providers: [ComprasService],
  exports: [ComprasService, MongooseModule],
})
export class ComprasModule {}

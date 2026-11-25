import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Donacion, DonacionSchema } from './schemas/donacion.schema';
import { DonacionesService } from './donaciones.service';
import { DonacionesController } from './donaciones.controller';
import { LotesModule } from '../lotes/lotes.module';

@Module({
  imports: [LotesModule, MongooseModule.forFeature([{ name: Donacion.name, schema: DonacionSchema }])],
  controllers: [DonacionesController],
  providers: [DonacionesService],
  exports: [DonacionesService, MongooseModule],
})
export class DonacionesModule {}

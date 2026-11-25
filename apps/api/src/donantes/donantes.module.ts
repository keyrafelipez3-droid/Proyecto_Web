import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Donante, DonanteSchema } from './schemas/donante.schema';
import { DonantesService } from './donantes.service';
import { DonantesController } from './donantes.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Donante.name, schema: DonanteSchema }])],
  controllers: [DonantesController],
  providers: [DonantesService],
  exports: [DonantesService, MongooseModule],
})
export class DonantesModule {}

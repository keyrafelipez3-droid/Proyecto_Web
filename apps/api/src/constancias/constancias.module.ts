import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Constancia, ConstanciaSchema } from './schemas/constancia.schema';
import { ConstanciasService } from './constancias.service';
import { ConstanciasController } from './constancias.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Constancia.name, schema: ConstanciaSchema }])],
  controllers: [ConstanciasController],
  providers: [ConstanciasService],
})
export class ConstanciasModule {}

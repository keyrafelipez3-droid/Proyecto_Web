import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Convenio, ConvenioSchema } from './schemas/convenio.schema';
import { ConveniosService } from './convenios.service';
import { ConveniosController } from './convenios.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Convenio.name, schema: ConvenioSchema }])],
  controllers: [ConveniosController],
  providers: [ConveniosService],
  exports: [ConveniosService, MongooseModule],
})
export class ConveniosModule {}

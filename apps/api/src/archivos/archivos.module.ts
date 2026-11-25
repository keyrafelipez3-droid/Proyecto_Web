import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Archivo, ArchivoSchema } from './schemas/archivo.schema';
import { ArchivosService } from './archivos.service';
import { ArchivosController } from './archivos.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Archivo.name, schema: ArchivoSchema }])],
  controllers: [ArchivosController],
  providers: [ArchivosService],
  exports: [ArchivosService],
})
export class ArchivosModule {}

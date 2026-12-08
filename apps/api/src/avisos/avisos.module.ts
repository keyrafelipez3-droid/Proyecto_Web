import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Aviso, AvisoSchema } from './schemas/aviso.schema';
import { AvisosService } from './avisos.service';
import { AvisosController } from './avisos.controller';
import { CorreoService } from './correo.service';

/** Global: cualquier módulo puede avisar sin importarlo. */
@Global()
@Module({
  imports: [MongooseModule.forFeature([{ name: Aviso.name, schema: AvisoSchema }])],
  controllers: [AvisosController],
  providers: [AvisosService, CorreoService],
  exports: [AvisosService, CorreoService],
})
export class AvisosModule {}

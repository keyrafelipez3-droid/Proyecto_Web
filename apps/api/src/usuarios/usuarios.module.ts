import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Usuario, UsuarioSchema } from './schemas/usuario.schema';
import { FirmaTerminos, FirmaTerminosSchema } from './schemas/firma-terminos.schema';
import { UsuariosService } from './usuarios.service';
import { UsuariosController } from './usuarios.controller';

@Module({
  imports: [MongooseModule.forFeature([
      { name: Usuario.name, schema: UsuarioSchema },
      { name: FirmaTerminos.name, schema: FirmaTerminosSchema },
    ])],
  controllers: [UsuariosController],
  providers: [UsuariosService],
  exports: [UsuariosService],
})
export class UsuariosModule {}

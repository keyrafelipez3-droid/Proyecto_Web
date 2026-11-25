import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Bitacora, BitacoraSchema } from './schemas/bitacora.schema';
import { BitacoraService } from './bitacora.service';
import { BitacoraController } from './bitacora.controller';

/** Global: BitacoraService se puede inyectar en cualquier módulo sin importarlo. */
@Global()
@Module({
  imports: [MongooseModule.forFeature([{ name: Bitacora.name, schema: BitacoraSchema }])],
  controllers: [BitacoraController],
  providers: [BitacoraService],
  exports: [BitacoraService],
})
export class BitacoraModule {}

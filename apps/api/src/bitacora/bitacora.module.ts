import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Bitacora, BitacoraSchema } from './schemas/bitacora.schema';
import { BitacoraService } from './bitacora.service';
import { BitacoraController } from './bitacora.controller';

@Global()
@Module({
  imports: [MongooseModule.forFeature([{ name: Bitacora.name, schema: BitacoraSchema }])],
  controllers: [BitacoraController],
  providers: [BitacoraService],
  exports: [BitacoraService],
})
export class BitacoraModule {}

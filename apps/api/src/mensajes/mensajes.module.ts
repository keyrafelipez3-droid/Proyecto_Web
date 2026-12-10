import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Conversacion, ConversacionSchema } from './schemas/conversacion.schema';
import { MensajesController } from './mensajes.controller';
import { MensajesService } from './mensajes.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Conversacion.name, schema: ConversacionSchema }])],
  controllers: [MensajesController],
  providers: [MensajesService],
})
export class MensajesModule {}

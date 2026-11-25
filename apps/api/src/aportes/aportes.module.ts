import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Aporte, AporteSchema } from './schemas/aporte.schema';
import { AportesService } from './aportes.service';
import { AportesController } from './aportes.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Aporte.name, schema: AporteSchema }])],
  controllers: [AportesController],
  providers: [AportesService],
  exports: [AportesService, MongooseModule],
})
export class AportesModule {}

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Retiro, RetiroSchema } from './schemas/retiro.schema';
import { RetirosService } from './retiros.service';
import { RetirosController } from './retiros.controller';
import { LotesModule } from '../lotes/lotes.module';

@Module({
  imports: [LotesModule, MongooseModule.forFeature([{ name: Retiro.name, schema: RetiroSchema }])],
  controllers: [RetirosController],
  providers: [RetirosService],
})
export class RetirosModule {}

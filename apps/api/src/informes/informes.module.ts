import { Module } from '@nestjs/common';
import { InformesController } from './informes.controller';

@Module({ controllers: [InformesController] })
export class InformesModule {}

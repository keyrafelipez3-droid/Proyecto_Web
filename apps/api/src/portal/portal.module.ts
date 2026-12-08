import { Module } from '@nestjs/common';
import { PortalController } from './portal.controller';
import { PortalService } from './portal.service';
import { DonacionesModule } from '../donaciones/donaciones.module';

@Module({ imports: [DonacionesModule], controllers: [PortalController], providers: [PortalService] })
export class PortalModule {}

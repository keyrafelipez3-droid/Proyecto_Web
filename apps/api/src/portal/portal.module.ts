import { Module } from '@nestjs/common';
import { PortalController } from './portal.controller';
import { PortalService } from './portal.service';

/** Portal de autoservicio para donantes y organizaciones. */
@Module({ controllers: [PortalController], providers: [PortalService] })
export class PortalModule {}

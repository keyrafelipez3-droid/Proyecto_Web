import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Organizacion, OrganizacionSchema } from './schemas/organizacion.schema';
import { OrganizacionesService } from './organizaciones.service';
import { OrganizacionesController } from './organizaciones.controller';

@Module({
  imports: [MongooseModule.forFeature([{ name: Organizacion.name, schema: OrganizacionSchema }])],
  controllers: [OrganizacionesController],
  providers: [OrganizacionesService],
  exports: [OrganizacionesService, MongooseModule],
})
export class OrganizacionesModule {}

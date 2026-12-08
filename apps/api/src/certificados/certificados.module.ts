import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { AuthCommonModule } from '../common/auth/auth-common.module';

import {
  Certificado,
  CertificadoSchema,
} from './schemas/certificado.schema';

import { CertificadosController } from './certificados.controller';
import { CertificadosService } from './certificados.service';

@Module({
  imports: [
    AuthCommonModule,
    MongooseModule.forFeature([
      {
        name: Certificado.name,
        schema: CertificadoSchema,
      },
    ]),
  ],
  controllers: [CertificadosController],
  providers: [CertificadosService],
  exports: [CertificadosService],
})
export class CertificadosModule {}
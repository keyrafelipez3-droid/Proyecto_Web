import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  StreamableFile,
} from '@nestjs/common';

import {
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { CertificadosService } from './certificados.service';
import { CreateCertificadoDto } from './dto/create-certificado.dto';

import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('certificados')
@Controller('certificados')
export class CertificadosController {
  constructor(
    private readonly service: CertificadosService,
  ) {}

  @Get('beneficiarios')
  @Protegido('administrador')
  @ApiOperation({ summary: 'Listar beneficiarios con participaciones o aportes válidos' })
  beneficiarios() {
    return this.service.beneficiariosElegibles();
  }

  @Post()
  @Protegido('administrador')
  @ApiOperation({
    summary: 'Emitir un certificado',
  })
  crear(
    @Body() dto: CreateCertificadoDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.crear(dto, user);
  }

  @Get()
  @Protegido(
    'administrador',
    'voluntario',
    'donante',
  )
  @ApiOperation({
    summary: 'Listar certificados autorizados',
  })
  listar(
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.listar(user);
  }

  @Get(':id')
  @Protegido(
    'administrador',
    'voluntario',
    'donante',
  )
  buscar(
    @Param('id', ParseObjectIdPipe) id: string,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.buscarPorId(id, user);
  }

  @Get(':id/pdf')
  @Protegido(
    'administrador',
    'voluntario',
    'donante',
  )
  @ApiOperation({
    summary: 'Descargar certificado PDF',
  })
  async descargarPdf(
    @Param('id', ParseObjectIdPipe) id: string,
    @UsuarioActual() user: UsuarioToken,
  ) {
    const buffer = await this.service.generarPdf(
      id,
      user,
    );

    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition:
        `attachment; filename="certificado-${id}.pdf"`,
      length: buffer.length,
    });
  }

  @Patch(':id/anular')
  @Protegido('administrador')
  @ApiOperation({
    summary: 'Anular un certificado',
  })
  anular(
    @Param('id', ParseObjectIdPipe) id: string,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.anular(id, user);
  }
}

import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiProperty, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RouteConfig } from '@nestjs/platform-fastify';
import { IsBoolean } from 'class-validator';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { CertificadosService } from './certificados.service';

class ReconocimientoDto {
  @ApiProperty({ example: true, description: 'true: acepto aparecer en la página pública de quienes ayudan' })
  @IsBoolean()
  publico: boolean;
}

@ApiTags('certificados')
@Controller('certificados')
export class CertificadosController {
  constructor(private readonly service: CertificadosService) {}

  @Get('reconocimientos')
  @RouteConfig({ rateLimit: { max: 30, timeWindow: '1 minute' } })
  @ApiOperation({ summary: 'Pública: donantes y voluntarios que aceptaron aparecer, con lo que aportaron (sin montos en Bs)' })
  reconocimientos() {
    return this.service.reconocimientos();
  }

  @Get('verificar/:codigo')
  @RouteConfig({ rateLimit: { max: 20, timeWindow: '1 minute' } })
  @ApiOperation({ summary: 'Pública: verifica un certificado por su código' })
  verificar(@Param('codigo') codigo: string) {
    return this.service.verificar(codigo);
  }

  @Get('mio')
  @Protegido('donante', 'voluntario', 'coordinador')
  @ApiOperation({ summary: 'Vista previa de mi certificado y mi consentimiento de reconocimiento público' })
  vista(@UsuarioActual() u: UsuarioToken) {
    return this.service.vistaPrevia(u.sub);
  }

  @Get('mios')
  @Protegido('donante', 'voluntario', 'coordinador')
  @ApiOperation({ summary: 'Mis certificados emitidos' })
  mios(@UsuarioActual() u: UsuarioToken) {
    return this.service.misCertificados(u.sub);
  }

  @Post('mio')
  @Protegido('donante', 'voluntario', 'coordinador')
  @RouteConfig({ rateLimit: { max: 10, timeWindow: '10 minutes' } })
  @ApiOperation({ summary: 'Emitir mi certificado de reconocimiento (uno por día)' })
  emitir(@UsuarioActual() u: UsuarioToken) {
    return this.service.emitir(u.sub);
  }

  @Patch('reconocimiento')
  @Protegido('donante', 'voluntario', 'coordinador')
  @ApiOperation({ summary: 'Aceptar o quitar mi aparición en la página pública de quienes ayudan' })
  reconocimiento(@UsuarioActual() u: UsuarioToken, @Body() dto: ReconocimientoDto) {
    return this.service.cambiarReconocimiento(u.sub, dto.publico);
  }

  @Get()
  @Protegido('administrador')
  @ApiOperation({ summary: 'Todos los certificados emitidos' })
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'tipo', required: false, enum: ['donante', 'voluntario'] })
  listar(@Query('q') q?: string, @Query('tipo') tipo?: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.service.listar({ q, tipo, page: Number(page), limit: Number(limit) });
  }
}

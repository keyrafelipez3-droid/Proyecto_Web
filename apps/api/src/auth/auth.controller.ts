import { Body, Controller, Get, HttpCode, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiTooManyRequestsResponse } from '@nestjs/swagger';
import { RouteConfig } from '@nestjs/platform-fastify';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { AceptarTerminosDto, CambiarClaveDto, RegistroDto } from '../usuarios/dto/create-usuario.dto';
import { SinTerminos, VERSION_TERMINOS } from '../common/terminos';
import { UsuariosService } from '../usuarios/usuarios.service';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly service: AuthService,
    private readonly usuarios: UsuariosService,
  ) {}

  @Post('login')
  @HttpCode(200)
  @RouteConfig({
    rateLimit: {
      max: 10,
      timeWindow: '1 minute',
      // Se cuenta por cuenta (email), no por IP: detrás del proxy de Render todos comparten IP
      // y un intento fallido de una persona bloqueaba el login de todas.
      hook: 'preHandler',
      keyGenerator: (req: { body?: { email?: unknown }; ip: string }) =>
        typeof req.body?.email === 'string' ? `login:${req.body.email.toLowerCase().trim()}` : `login-ip:${req.ip}`,
    },
  })
  @ApiTooManyRequestsResponse({ description: 'Más de 10 intentos en un minuto para la misma cuenta' })
  @ApiOperation({ summary: 'Iniciar sesión. Devuelve el token JWT (access_token).' })
  login(@Body() dto: LoginDto) {
    return this.service.login(dto);
  }

  @Post('registro')
  @RouteConfig({ rateLimit: { max: 5, timeWindow: '10 minutes' } })
  @ApiOperation({ summary: 'Registro de donantes u organizaciones (queda pendiente de aprobación)' })
  registro(@Body() dto: RegistroDto) {
    return this.service.registro(dto);
  }

  @Get('perfil')
  @Protegido()
  @SinTerminos()
  @ApiOperation({ summary: 'Datos del usuario del token' })
  perfil(@UsuarioActual() user: UsuarioToken) {
    return user;
  }

  @Get('terminos')
  @ApiOperation({ summary: 'Versión vigente de los términos y condiciones (pública)' })
  terminos() {
    return { version: VERSION_TERMINOS };
  }

  @Patch('aceptar-terminos')
  @Protegido('coordinador', 'voluntario', 'donante', 'organizacion')
  @SinTerminos()
  @ApiOperation({ summary: 'Aceptar los términos y condiciones vigentes (queda la fecha y la versión)' })
  aceptarTerminos(@Body() dto: AceptarTerminosDto, @UsuarioActual() user: UsuarioToken) {
    return this.usuarios.aceptarTerminos(user.sub, dto.version);
  }

  @Patch('cambiar-clave')
  @Protegido('coordinador', 'voluntario', 'donante', 'organizacion')
  @SinTerminos()
  @ApiOperation({ summary: 'Cambiar la propia contraseña (pide la actual)' })
  cambiarClave(@Body() dto: CambiarClaveDto, @UsuarioActual() user: UsuarioToken) {
    return this.usuarios.cambiarClave(user.sub, dto.actual, dto.nueva);
  }
}

import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiTooManyRequestsResponse } from '@nestjs/swagger';
import { RouteConfig } from '@nestjs/platform-fastify';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegistroDto } from '../usuarios/dto/create-usuario.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Post('login')
  @HttpCode(200)
  // Máximo 10 intentos por minuto por IP: frena a quien intenta adivinar contraseñas.
  @RouteConfig({ rateLimit: { max: 10, timeWindow: '1 minute' } })
  @ApiTooManyRequestsResponse({ description: 'Más de 10 intentos en un minuto' })
  @ApiOperation({ summary: 'Iniciar sesión. Devuelve el token JWT (access_token).' })
  login(@Body() dto: LoginDto) {
    return this.service.login(dto);
  }

  @Post('registro')
  @ApiOperation({ summary: 'Registro de donantes u organizaciones (queda pendiente de aprobación)' })
  registro(@Body() dto: RegistroDto) {
    return this.service.registro(dto);
  }

  @Get('perfil')
  @Protegido()
  @ApiOperation({ summary: 'Datos del usuario del token' })
  perfil(@UsuarioActual() user: UsuarioToken) {
    return user;
  }
}

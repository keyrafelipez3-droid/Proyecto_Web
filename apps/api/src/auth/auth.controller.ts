import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags, ApiTooManyRequestsResponse } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { RouteConfig } from '@nestjs/platform-fastify';
import { AuthService } from './auth.service';
import { CodigoDto, LoginDto, OlvideDto, RestablecerDto } from './dto/login.dto';
import { AceptarTerminosDto, CambiarClaveDto, FotoPerfilDto, RegistroDto } from '../usuarios/dto/create-usuario.dto';
import { SinTerminos, VERSION_TERMINOS } from '../common/terminos';
import { UsuariosService } from '../usuarios/usuarios.service';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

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

  @Post('olvide')
  @HttpCode(200)
  @RouteConfig({ rateLimit: { max: 5, timeWindow: '15 minutes' } })
  @ApiOperation({ summary: 'Olvidé mi contraseña: envía un enlace de un solo uso (30 min) al correo. Responde igual exista o no la cuenta.' })
  olvide(@Body() dto: OlvideDto) {
    return this.service.olvide(dto.email);
  }

  @Post('restablecer')
  @HttpCode(200)
  @RouteConfig({ rateLimit: { max: 10, timeWindow: '15 minutes' } })
  @ApiOperation({ summary: 'Elegir una contraseña nueva con el enlace recibido' })
  restablecer(@Body() dto: RestablecerDto) {
    return this.usuarios.restablecer(dto.token, dto.nueva);
  }

  @Post('dos-pasos/iniciar')
  @Protegido('coordinador', 'voluntario', 'donante', 'organizacion')
  @ApiOperation({ summary: 'Empezar a activar la verificación en dos pasos: devuelve el secreto y el enlace otpauth para el código QR' })
  iniciarDosPasos(@UsuarioActual() user: UsuarioToken) {
    return this.usuarios.iniciarDosPasos(user.sub);
  }

  @Post('dos-pasos/activar')
  @HttpCode(200)
  @Protegido('coordinador', 'voluntario', 'donante', 'organizacion')
  @RouteConfig({ rateLimit: { max: 10, timeWindow: '5 minutes' } })
  @ApiOperation({ summary: 'Confirmar con el primer código de la aplicación y dejar activa la verificación en dos pasos' })
  activarDosPasos(@UsuarioActual() user: UsuarioToken, @Body() dto: CodigoDto) {
    return this.usuarios.activarDosPasos(user.sub, dto.codigo);
  }

  @Post('dos-pasos/desactivar')
  @HttpCode(200)
  @Protegido('coordinador', 'voluntario', 'donante', 'organizacion')
  @RouteConfig({ rateLimit: { max: 10, timeWindow: '5 minutes' } })
  @ApiOperation({ summary: 'Desactivar la verificación en dos pasos (pide un código válido)' })
  desactivarDosPasos(@UsuarioActual() user: UsuarioToken, @Body() dto: CodigoDto) {
    return this.usuarios.desactivarDosPasos(user.sub, dto.codigo);
  }

  @Get('perfil')
  @Protegido()
  @SinTerminos()
  @ApiOperation({ summary: 'Datos del usuario del token' })
  async perfil(@UsuarioActual() user: UsuarioToken) {
    const u = (await this.usuarios.buscarPorId(user.sub)) as { totpActivo?: boolean };
    return { ...user, dosPasos: Boolean(u.totpActivo) };
  }

  @Post('usuarios/:id/enlace-restablecer')
  @Protegido('administrador')
  @ApiOperation({ summary: 'Administrador: genera un enlace de un solo uso (30 min) para que la persona elija una contraseña nueva' })
  enlaceRestablecer(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.enlaceParaUsuario(id, user.sub);
  }

  @Patch('usuarios/:id/quitar-dos-pasos')
  @Protegido('administrador')
  @ApiOperation({ summary: 'Administrador: quita la verificación en dos pasos de una persona que perdió su teléfono' })
  quitarDosPasos(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.usuarios.quitarDosPasos(id, user.sub);
  }

  @Get('yo')
  @Protegido()
  @SinTerminos()
  @ApiOperation({ summary: 'Mis datos guardados (nombre, email, foto de perfil)' })
  yo(@UsuarioActual() user: UsuarioToken) {
    return this.usuarios.miPerfil(user.sub);
  }

  @Patch('foto')
  @Protegido()
  @RouteConfig({ rateLimit: { max: 20, timeWindow: '10 minutes' } })
  @ApiOperation({ summary: 'Poner o quitar mi foto de perfil (enlace https; vacío la quita)' })
  cambiarFoto(@Body() dto: FotoPerfilDto, @UsuarioActual() user: UsuarioToken) {
    return this.usuarios.cambiarFoto(user.sub, dto.foto);
  }

  @Get('terminos')
  @ApiOperation({ summary: 'Versión vigente de los términos y condiciones (pública)' })
  terminos() {
    return { version: VERSION_TERMINOS };
  }

  @Patch('aceptar-terminos')
  @Protegido('coordinador', 'voluntario', 'donante', 'organizacion')
  @SinTerminos()
  @RouteConfig({ rateLimit: { max: 10, timeWindow: '10 minutes' } })
  @ApiOperation({ summary: 'Firmar y aceptar los términos vigentes (queda la firma, el nombre, la fecha, la IP y el dispositivo)' })
  aceptarTerminos(@Body() dto: AceptarTerminosDto, @UsuarioActual() user: UsuarioToken, @Req() req: FastifyRequest) {
    const agente = req.headers['user-agent'];
    return this.usuarios.aceptarTerminos(user.sub, dto, { ip: req.ip, dispositivo: Array.isArray(agente) ? agente[0] : agente });
  }

  @Get('firmas')
  @Protegido('administrador')
  @ApiOperation({ summary: 'Quiénes firmaron los términos: nombre, documento, rol, versión, fecha, IP y dispositivo' })
  @ApiQuery({ name: 'q', required: false, description: 'Busca por nombre, email o carnet' })
  @ApiQuery({ name: 'version', required: false })
  @ApiQuery({ name: 'rol', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  firmas(
    @Query('q') buscar?: string,
    @Query('version') version?: string,
    @Query('rol') rol?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.usuarios.listarFirmas({ buscar, version, rol, page: Number(page), limit: Number(limit) });
  }

  @Get('mi-firma')
  @Protegido('coordinador', 'voluntario', 'donante', 'organizacion')
  @ApiOperation({ summary: 'Mi última firma de los términos, para descargar mi copia del contrato' })
  miFirma(@UsuarioActual() user: UsuarioToken) {
    return this.usuarios.miFirma(user.sub);
  }

  @Get('firmas/:id')
  @Protegido('administrador')
  @ApiOperation({ summary: 'Una firma con su imagen' })
  firma(@Param('id') id: string) {
    return this.usuarios.verFirma(id);
  }

  @Patch('cambiar-clave')
  @Protegido('coordinador', 'voluntario', 'donante', 'organizacion')
  @SinTerminos()
  @ApiOperation({ summary: 'Cambiar la propia contraseña (pide la actual)' })
  cambiarClave(@Body() dto: CambiarClaveDto, @UsuarioActual() user: UsuarioToken) {
    return this.usuarios.cambiarClave(user.sub, dto.actual, dto.nueva);
  }
}

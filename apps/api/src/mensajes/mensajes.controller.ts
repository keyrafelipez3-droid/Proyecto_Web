import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RouteConfig } from '@nestjs/platform-fastify';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { MensajesService } from './mensajes.service';
import { CrearConversacionDto, ResponderDto } from './dto/mensajes.dto';

@ApiTags('mensajes')
@Controller()
export class MensajesController {
  constructor(private readonly service: MensajesService) {}

  @Get('avisos/panel')
  @Protegido()
  @ApiOperation({ summary: 'Avisos del panel de notificaciones, agrupados por tema y según el rol' })
  avisos(@UsuarioActual() user: UsuarioToken) {
    return this.service.avisos(user);
  }

  @Get('conversaciones')
  @Protegido()
  @ApiOperation({ summary: 'Mis conversaciones con el Banco (el Banco ve todas)' })
  @ApiQuery({ name: 'tema', required: false })
  @ApiQuery({ name: 'estado', required: false, enum: ['abierta', 'cerrada'] })
  listar(
    @UsuarioActual() user: UsuarioToken,
    @Query('tema') tema?: string,
    @Query('estado') estado?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.listar(user, { tema, estado, page: Number(page), limit: Number(limit) });
  }

  @Get('conversaciones/contactos')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Organizaciones, donantes y voluntarios a los que el Banco puede escribir' })
  contactos(@Query('q') q?: string) {
    return this.service.contactos(q);
  }

  @Get('conversaciones/:id')
  @Protegido()
  @ApiOperation({ summary: 'Una conversación con todos sus mensajes (la marca como leída)' })
  ver(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.ver(id, user);
  }

  @Post('conversaciones')
  @Protegido()
  @RouteConfig({ rateLimit: { max: 20, timeWindow: '10 minutes' } })
  @ApiOperation({ summary: 'Escribir al Banco (reclamo, urgente, duda, sugerencia u otro). El Banco indica personaId.' })
  crear(@Body() dto: CrearConversacionDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user);
  }

  @Post('conversaciones/:id/mensajes')
  @Protegido()
  @RouteConfig({ rateLimit: { max: 60, timeWindow: '10 minutes' } })
  @ApiOperation({ summary: 'Responder en una conversación' })
  responder(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: ResponderDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.responder(id, dto.texto, user);
  }

  @Patch('conversaciones/:id/cerrar')
  @Protegido()
  @ApiOperation({ summary: 'Dar por resuelta una conversación' })
  cerrar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.cerrar(id, user);
  }
}

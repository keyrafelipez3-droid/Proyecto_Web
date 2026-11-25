import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { SolicitudesService } from './solicitudes.service';
import { CreateSolicitudDto, RechazarSolicitudDto, UpdateSolicitudDto } from './dto/create-solicitud.dto';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('solicitudes')
@Controller('solicitudes')
export class SolicitudesController {
  constructor(private readonly service: SolicitudesService) {}

  @Get()
  @Protegido('coordinador', 'voluntario', 'organizacion')
  @ApiOperation({ summary: 'Listar solicitudes (filtros: estado, prioridad, organizacionId, emergenciaId)' })
  @ApiQuery({ name: 'prioridad', required: false })
  @ApiQuery({ name: 'organizacionId', required: false })
  @ApiQuery({ name: 'emergenciaId', required: false })
  listar(
    @Query() query: ListarQueryDto,
    @UsuarioActual() user: UsuarioToken,
    @Query('prioridad') prioridad?: string,
    @Query('organizacionId') organizacionId?: string,
    @Query('emergenciaId') emergenciaId?: string,
  ) {
    return this.service.listarPara({ ...query, prioridad, organizacionId, emergenciaId }, user);
  }

  @Get(':id')
  @Protegido('coordinador', 'voluntario', 'organizacion')
  @ApiOperation({ summary: 'Ver una solicitud' })
  ver(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.verPara(id, user);
  }

  @Post()
  @Protegido('coordinador', 'organizacion')
  @ApiOperation({ summary: 'Crear una solicitud (organización verificada o emergencia activa)' })
  crear(@Body() dto: CreateSolicitudDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crearPara(dto, user);
  }

  @Patch(':id')
  @Protegido('coordinador', 'organizacion')
  @ApiOperation({ summary: 'Editar una solicitud pendiente' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateSolicitudDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.editarPara(id, dto, user);
  }

  @Patch(':id/aprobar')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Aprobar una solicitud pendiente' })
  aprobar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.aprobar(id, user.sub);
  }

  @Patch(':id/rechazar')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Rechazar una solicitud (motivo obligatorio)' })
  rechazar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: RechazarSolicitudDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.rechazar(id, dto.motivo, user.sub);
  }

  @Patch(':id/desactivar')
  @Protegido('coordinador', 'organizacion')
  @ApiOperation({ summary: 'Cancelar una solicitud (estado = cancelada). No se borra.' })
  cancelar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.cancelar(id, user);
  }
}

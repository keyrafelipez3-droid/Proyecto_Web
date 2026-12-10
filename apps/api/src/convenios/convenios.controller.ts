import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ConveniosService } from './convenios.service';
import { CreateConvenioDto } from './dto/create-convenio.dto';
import { UpdateConvenioDto } from './dto/update-convenio.dto';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('convenios')
@Controller('convenios')
export class ConveniosController {
  constructor(private readonly service: ConveniosService) {}

  @Get()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Listar convenios (?q=texto&page=1&limit=20)' })
  @ApiQuery({ name: 'donanteId', required: false })
  @ApiQuery({ name: 'frecuencia', required: false })
  listar(@Query() query: ListarQueryDto,
    @Query('donanteId') donanteId?: string,
    @Query('frecuencia') frecuencia?: string) {
    return this.service.listar({ ...query, donanteId, frecuencia });
  }

  @Get('por-vencer')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Convenios vigentes que vencen en los próximos días (?dias=30)' })
  @ApiQuery({ name: 'dias', required: false, example: 30 })
  porVencer(@Query('dias') dias?: string) {
    return this.service.porVencer(Number(dias) || 30);
  }

  @Get(':id/historial')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Todas las versiones de un convenio' })
  historial(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.historial(id);
  }

  @Post(':id/nueva-version')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Crea la versión siguiente (version + 1) y marca la anterior como reemplazado' })
  nuevaVersion(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateConvenioDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.nuevaVersion(id, dto, user.sub);
  }

  @Get(':id')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Ver un registro de convenios' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Crear un registro de convenios' })
  crear(@Body() dto: CreateConvenioDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user.sub);
  }

  @Patch(':id')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'No se permite editar en el lugar: usar POST /convenios/:id/nueva-version para conservar el historial' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateConvenioDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.editar(id, dto, user.sub);
  }

  @Patch(':id/desactivar')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Desactivar (activo = false). No se borra.' })
  desactivar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.desactivar(id, user.sub);
  }
}

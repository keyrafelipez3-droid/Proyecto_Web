import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { DonantesService } from './donantes.service';
import { CreateDonanteDto } from './dto/create-donante.dto';
import { UpdateDonanteDto } from './dto/update-donante.dto';
import { ListarGeoQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('donantes')
@Controller('donantes')
export class DonantesController {
  constructor(private readonly service: DonantesService) {}

  @Get()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Listar donantes (?q=texto&page=1&limit=20)' })
  listar(@Query() query: ListarGeoQueryDto) {
    return this.service.listar({ ...query });
  }

  @Get(':id/resumen')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Ficha del donante: datos, donaciones, kg recibidos, aportes y convenios' })
  resumen(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.resumen(id);
  }

  @Get(':id')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Ver un registro de donantes' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Crear un registro de donantes' })
  crear(@Body() dto: CreateDonanteDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user.sub);
  }

  @Patch(':id')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Editar un registro de donantes' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateDonanteDto,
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

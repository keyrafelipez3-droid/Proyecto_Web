import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { UsuariosService } from './usuarios.service';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/create-usuario.dto';
import { ListarGeoQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('usuarios')
@Protegido('administrador')
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly service: UsuariosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar usuarios (busca por nombre o email)' })
  @ApiQuery({ name: 'rolId', required: false })
  listar(@Query() query: ListarGeoQueryDto, @Query('rolId') rolId?: string) {
    return this.service.listar({ ...query, rolId });
  }

  @Get('equipo')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Personas del equipo activas (administración, coordinación y voluntariado), para asignar recojos' })
  equipo() {
    return this.service.equipo();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver un usuario' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @ApiOperation({ summary: 'Crear un usuario (la contraseña se guarda cifrada con bcrypt)' })
  crear(@Body() dto: CreateUsuarioDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user.sub);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Editar un usuario (también sirve para aprobar: estado = activo)' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateUsuarioDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.editar(id, dto, user.sub);
  }

  @Patch(':id/desactivar')
  @ApiOperation({ summary: 'Desactivar un usuario (estado = inactivo)' })
  desactivar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.desactivar(id, user.sub);
  }
}

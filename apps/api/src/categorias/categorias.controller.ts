import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CategoriasService } from './categorias.service';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('categorias')
@Controller('categorias')
export class CategoriasController {
  constructor(private readonly service: CategoriasService) {}

  @Get()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Listar categorias (?q=texto&page=1&limit=20)' })
  listar(@Query() query: ListarQueryDto) {
    return this.service.listar({ ...query });
  }

  @Get(':id')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Ver un registro de categorias' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Crear un registro de categorias' })
  crear(@Body() dto: CreateCategoriaDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user.sub);
  }

  @Patch(':id')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Editar un registro de categorias' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateCategoriaDto,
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

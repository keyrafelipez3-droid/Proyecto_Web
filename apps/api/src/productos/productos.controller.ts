import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ProductosService } from './productos.service';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('productos')
@Controller('productos')
export class ProductosController {
  constructor(private readonly service: ProductosService) {}

  @Get()
  @Protegido('coordinador', 'voluntario', 'organizacion')
  @ApiOperation({ summary: 'Listar productos (?q=texto&page=1&limit=20)' })
  @ApiQuery({ name: 'categoriaId', required: false })
  @ApiQuery({ name: 'unidad', required: false })
  listar(@Query() query: ListarQueryDto,
    @Query('categoriaId') categoriaId?: string,
    @Query('unidad') unidad?: string) {
    return this.service.listar({ ...query, categoriaId, unidad });
  }

  @Get(':id')
  @Protegido('coordinador', 'voluntario', 'organizacion')
  @ApiOperation({ summary: 'Ver un registro de productos' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Crear un registro de productos' })
  crear(@Body() dto: CreateProductoDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user.sub);
  }

  @Patch(':id')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Editar un registro de productos' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateProductoDto,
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

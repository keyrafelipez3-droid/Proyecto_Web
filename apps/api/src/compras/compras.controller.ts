import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ComprasService } from './compras.service';
import { CreateCompraDto } from './dto/create-compra.dto';
import { UpdateCompraDto } from './dto/update-compra.dto';
import { RecibirCompraDto } from './dto/recibir-compra.dto';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('compras')
@Controller('compras')
export class ComprasController {
  constructor(private readonly service: ComprasService) {}

  @Get()
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Listar compras (?q=texto&page=1&limit=20)' })
  @ApiQuery({ name: 'proveedorId', required: false })
  listar(@Query() query: ListarQueryDto,
    @Query('proveedorId') proveedorId?: string) {
    return this.service.listar({ ...query, proveedorId });
  }

  @Get(':id')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Ver un registro de compras' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Crear un registro de compras' })
  crear(@Body() dto: CreateCompraDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user.sub);
  }

  @Post(':id/recibir')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Recibir los productos comprados; crear lotes y entradas de inventario de una sola vez' })
  recibir(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: RecibirCompraDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.recibir(id, dto, user.sub);
  }

  @Patch(':id')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Editar un registro de compras' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateCompraDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.editar(id, dto, user.sub);
  }

  @Get(':id/lotes')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Lotes creados al recibir la compra' })
  lotes(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.lotesDeCompra(id);
  }

  @Patch(':id/desactivar')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Desactivar (activo = false (anula la compra)). No se borra.' })
  desactivar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.desactivar(id, user.sub);
  }
}

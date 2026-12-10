import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { LotesService } from './lotes.service';
import { CreateLoteDto } from './dto/create-lote.dto';
import { UpdateLoteDto } from './dto/update-lote.dto';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('lotes')
@Controller('lotes')
export class LotesController {
  constructor(private readonly service: LotesService) {}

  @Get()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Listar lotes (?q=texto&page=1&limit=20)' })
  @ApiQuery({ name: 'productoId', required: false })
  @ApiQuery({ name: 'ubicacionId', required: false })
  listar(@Query() query: ListarQueryDto,
    @Query('productoId') productoId?: string,
    @Query('ubicacionId') ubicacionId?: string) {
    return this.service.listar({ ...query, productoId, ubicacionId });
  }

  @Get('stock')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Stock disponible por producto' })
  stock() {
    return this.service.stock();
  }

  @Get('por-vencer')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Lotes que vencen en los próximos días (?dias=30), ordenados por vencimiento' })
  @ApiQuery({ name: 'dias', required: false, example: 30 })
  porVencer(@Query('dias') dias?: string) {
    return this.service.porVencer(Number(dias) || 30);
  }

  @Get('codigo/:codigo')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Buscar un lote por su código o por el texto del QR de la etiqueta (BAB-LOTE:L-AAAAMMDD-NNN)' })
  porCodigo(@Param('codigo') codigo: string) {
    return this.service.buscarPorCodigo(codigo);
  }

  @Get(':id/historia')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Trazabilidad completa del lote: origen, movimientos y entregas' })
  historia(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.historia(id);
  }

  @Get(':id/verificacion')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Control de calidad: ¿disponible cuadra con la suma de movimientos?' })
  verificar(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.verificar(id);
  }

  @Get(':id')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Ver un registro de lotes' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('administrador', 'coordinador', 'voluntario')
  @ApiOperation({ summary: 'Crear un lote (crea automáticamente su movimiento de entrada)' })
  crear(@Body() dto: CreateLoteDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user.sub);
  }

  @Patch(':id')
  @Protegido('administrador', 'coordinador', 'voluntario')
  @ApiOperation({ summary: 'Editar un lote (vencimiento, tipo de fecha y lote del fabricante: cantidad y ubicación cambian con movimientos)' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateLoteDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.editar(id, dto, user.sub);
  }

  @Patch(':id/desactivar')
  @Protegido('administrador', 'coordinador', 'voluntario')
  @ApiOperation({ summary: 'Desactivar (activo = false). No se borra.' })
  desactivar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.desactivar(id, user.sub);
  }
}

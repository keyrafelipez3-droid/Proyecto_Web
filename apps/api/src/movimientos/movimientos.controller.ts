import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { MovimientosService } from './movimientos.service';
import { CreateMovimientoDto } from './dto/create-movimiento.dto';
import { ListarMovimientosDto } from './dto/listar-movimientos.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

/** Solo POST y GET: los movimientos nunca se editan ni se borran. */
@ApiTags('movimientos')
@Controller('movimientos')
export class MovimientosController {
  constructor(private readonly service: MovimientosService) {}

  @Get()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Listar movimientos (filtros: loteId, tipo)' })
  listar(@Query() query: ListarMovimientosDto) {
    return this.service.listar(query);
  }

  @Get(':id')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Ver un movimiento' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('administrador', 'coordinador', 'voluntario')
  @ApiOperation({ summary: 'Registrar salida, traslado, ajuste o merma (actualiza el lote en la misma transacción)' })
  crear(@Body() dto: CreateMovimientoDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user.sub);
  }
}

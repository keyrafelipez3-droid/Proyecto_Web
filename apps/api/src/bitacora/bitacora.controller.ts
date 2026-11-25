import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { BitacoraService } from './bitacora.service';
import { ListarBitacoraDto } from './dto/listar-bitacora.dto';
import { Protegido } from '../common/auth/protegido.decorator';

/** Solo lectura: la bitácora no tiene POST, PATCH ni DELETE públicos. */
@ApiTags('bitacora')
@Protegido('administrador', 'coordinador')
@Controller('bitacora')
export class BitacoraController {
  constructor(private readonly service: BitacoraService) {}

  @Get()
  @ApiOperation({ summary: 'Listar la bitácora (filtros: tabla, accion, usuarioId)' })
  listar(@Query() query: ListarBitacoraDto) {
    return this.service.listar(query);
  }
}

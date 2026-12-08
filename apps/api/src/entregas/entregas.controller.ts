import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { EntregasService } from './entregas.service';
import { CreateEntregaDto } from './dto/create-entrega.dto';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('entregas')
@Controller('entregas')
export class EntregasController {
  constructor(private readonly service: EntregasService) {}

  @Get()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Listar entregas por solicitud u organización' })
  @ApiQuery({ name: 'solicitudId', required: false })
  @ApiQuery({ name: 'organizacionId', required: false })
  listar(
    @Query() query: ListarQueryDto,
    @Query('solicitudId') solicitudId?: string,
    @Query('organizacionId') organizacionId?: string,
  ) {
    if (organizacionId !== undefined) return this.service.listarParaOrganizacion(organizacionId, { ...query, solicitudId });
    return this.service.listar({ ...query, solicitudId });
  }

  @Get(':id')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Ver una entrega (datos del comprobante)' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Registrar una entrega: descuenta lotes (primero en vencer) con movimientos de salida' })
  crear(@Body() dto: CreateEntregaDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.registrar(dto, user.sub);
  }
}

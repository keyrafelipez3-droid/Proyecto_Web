import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { RetirosService } from './retiros.service';
import { AvisoRetiroDto, BuscarRetiroDto, CerrarRetiroDto, CrearRetiroDto } from './dto/retiro.dto';

@ApiTags('retiros')
@Controller('retiros')
export class RetirosController {
  constructor(private readonly service: RetirosService) {}

  @Get()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Retiros de producto (recall), los abiertos primero' })
  listar(@Query() query: ListarQueryDto) {
    return this.service.listar({ ...query, orden: query.orden ?? 'estado', dir: query.dir ?? 'asc' });
  }

  @Get('vista-previa')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Qué lotes y entregas afectaría un retiro (?productoId&loteFabricante&vencimiento), sin cambiar nada' })
  vistaPrevia(@Query() q: BuscarRetiroDto) {
    return this.service.vistaPrevia(q);
  }

  @Get(':id')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Ver un retiro con sus lotes retenidos y las entregas a avisar' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Iniciar un retiro: bloquea los lotes en bodega, lista las entregas hechas y avisa a las organizaciones' })
  crear(@Body() dto: CrearRetiroDto, @UsuarioActual() u: UsuarioToken) {
    return this.service.crearRetiro(dto, u.sub);
  }

  @Patch(':id/entregas/:entregaId/avisada')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Confirmar que se avisó a quien recibió una entrega afectada' })
  avisada(
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('entregaId', ParseObjectIdPipe) entregaId: string,
    @Body() dto: AvisoRetiroDto,
    @UsuarioActual() u: UsuarioToken,
  ) {
    return this.service.marcarAvisada(id, entregaId, dto.nota, u);
  }

  @Patch(':id/cerrar')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Cerrar el retiro: dar de baja lo retenido (merma) o liberarlo si fue falsa alarma' })
  cerrar(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: CerrarRetiroDto, @UsuarioActual() u: UsuarioToken) {
    return this.service.cerrar(id, dto, u.sub);
  }
}

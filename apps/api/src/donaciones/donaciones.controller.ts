import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { DonacionesService } from './donaciones.service';
import { hoyLocal } from '../common/fechas';
import { CreateDonacionDto, RecibirDonacionDto } from './dto/create-donacion.dto';
import { UpdateDonacionDto } from './dto/update-donacion.dto';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('donaciones')
@Controller('donaciones')
export class DonacionesController {
  constructor(private readonly service: DonacionesService) {}

  @Get()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Listar donaciones (?q=texto&page=1&limit=20)' })
  @ApiQuery({ name: 'donanteId', required: false })
  @ApiQuery({ name: 'ubicacionId', required: false })
  @ApiQuery({ name: 'punto', required: false })
  @ApiQuery({ name: 'campanaId', required: false })
  listar(@Query() query: ListarQueryDto,
    @Query('donanteId') donanteId?: string,
    @Query('ubicacionId') ubicacionId?: string,
    @Query('punto') punto?: string,
    @Query('campanaId') campanaId?: string) {
    return this.service.listar({ ...query, donanteId, ubicacionId, punto, campanaId });
  }

  @Get(':id/lotes')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Lotes que entraron al inventario desde esta donación' })
  lotes(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.lotesDeDonacion(id);
  }

  @Post(':id/recibir')
  @Protegido('administrador', 'coordinador', 'voluntario')
  @ApiOperation({ summary: 'Recepción: marca recibida, guarda rechazos/fotos y crea los lotes (una transacción)' })
  recibir(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: RecibirDonacionDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.recibir(id, dto, user.sub);
  }

  @Get('agenda')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Agenda de recojos y donaciones por llegar (?desde=AAAA-MM-DD&hasta=AAAA-MM-DD, por defecto 14 días)' })
  @ApiQuery({ name: 'desde', required: false })
  @ApiQuery({ name: 'hasta', required: false })
  agenda(@Query('desde') desde?: string, @Query('hasta') hasta?: string) {
    const dia = /^\d{4}-\d{2}-\d{2}$/;
    const d = desde && dia.test(desde) ? desde : hoyLocal();
    const h = hasta && dia.test(hasta) ? hasta : new Date(Date.parse(`${d}T00:00:00.000Z`) + 13 * 86400000).toISOString().slice(0, 10);
    return this.service.agenda(d, h);
  }

  @Get(':id')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Ver un registro de donaciones' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('administrador', 'coordinador', 'voluntario')
  @ApiOperation({ summary: 'Crear un registro de donaciones' })
  crear(@Body() dto: CreateDonacionDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user.sub);
  }

  @Patch(':id')
  @Protegido('administrador', 'coordinador', 'voluntario')
  @ApiOperation({ summary: 'Editar un registro de donaciones' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateDonacionDto,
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

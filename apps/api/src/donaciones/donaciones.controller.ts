import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { DonacionesService } from './donaciones.service';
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

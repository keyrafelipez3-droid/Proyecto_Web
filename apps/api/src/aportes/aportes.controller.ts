import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AportesService } from './aportes.service';
import { CreateAporteDto } from './dto/create-aporte.dto';
import { UpdateAporteDto } from './dto/update-aporte.dto';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('aportes')
@Controller('aportes')
export class AportesController {
  constructor(private readonly service: AportesService) {}

  @Get()
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Listar aportes (?q=texto&page=1&limit=20)' })
  @ApiQuery({ name: 'donanteId', required: false })
  @ApiQuery({ name: 'formaPago', required: false })
  listar(@Query() query: ListarQueryDto,
    @Query('donanteId') donanteId?: string,
    @Query('formaPago') formaPago?: string) {
    return this.service.listar({ ...query, donanteId, formaPago });
  }

  @Get('saldo')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Saldo disponible: suma de aportes menos suma de compras (Bs)' })
  saldo() {
    return this.service.saldo();
  }

  @Get(':id')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Ver un registro de aportes' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Crear un registro de aportes' })
  crear(@Body() dto: CreateAporteDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user.sub);
  }

  @Patch(':id')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Editar un registro de aportes' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateAporteDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.editar(id, dto, user.sub);
  }

  @Patch(':id/desactivar')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Desactivar (activo = false (anula el aporte)). No se borra.' })
  desactivar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.desactivar(id, user.sub);
  }
}

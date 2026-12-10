import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { ConstanciasService } from './constancias.service';
import { AnularConstanciaDto, EmitirConstanciaDto } from './dto/constancia.dto';

@ApiTags('constancias')
@Controller('constancias')
export class ConstanciasController {
  constructor(private readonly service: ConstanciasService) {}

  @Get()
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Constancias de donación emitidas (número correlativo)' })
  @ApiQuery({ name: 'donanteId', required: false })
  @ApiQuery({ name: 'origenId', required: false })
  listar(@Query() q: ListarQueryDto, @Query('donanteId') donanteId?: string, @Query('origenId') origenId?: string) {
    return this.service.listar({ ...q, donanteId, origenId, orden: q.orden ?? 'numero' });
  }

  @Get('emisor')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Datos del Banco de Alimentos que salen en la constancia (BAB_NIT, BAB_RAZON_SOCIAL…)' })
  emisor() {
    return this.service.emisor();
  }

  @Get('mias')
  @Protegido('donante')
  @ApiOperation({ summary: 'Donante: mis constancias' })
  mias(@UsuarioActual() u: UsuarioToken) {
    return this.service.delDonante(u.sub);
  }

  @Get(':id')
  @Protegido('coordinador', 'donante')
  @ApiOperation({ summary: 'Ver una constancia (el donante solo las suyas)' })
  ver(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() u: UsuarioToken) {
    return this.service.verPara(id, u);
  }

  @Post()
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Emitir la constancia de una donación recibida o de un aporte (si ya existe, devuelve la misma)' })
  emitir(@Body() dto: EmitirConstanciaDto, @UsuarioActual() u: UsuarioToken) {
    return this.service.emitir(dto, u.sub);
  }

  @Patch(':id/anular')
  @Protegido('administrador')
  @ApiOperation({ summary: 'Anular una constancia emitida con un error (queda en el registro; se emite otra con un número nuevo)' })
  anular(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: AnularConstanciaDto, @UsuarioActual() u: UsuarioToken) {
    return this.service.anular(id, dto.motivo, u.sub);
  }
}

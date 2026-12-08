import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PortalService } from './portal.service';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { AnunciarDonacionDto } from './dto/anunciar-donacion.dto';

@ApiTags('mi (portal)')
@Controller('mi')
export class PortalController {
  constructor(private readonly service: PortalService) {}

  @Get('donante/resumen')
  @Protegido('donante')
  @ApiOperation({ summary: 'Donante: totales y a cuántas entregas llegaron sus donaciones' })
  resumenDonante(@UsuarioActual() u: UsuarioToken) {
    return this.service.resumenDonante(u.sub);
  }

  @Get('donante/donaciones')
  @Protegido('donante')
  @ApiOperation({ summary: 'Donante: sus donaciones con los lotes que generaron' })
  donaciones(@UsuarioActual() u: UsuarioToken) {
    return this.service.donacionesDonante(u.sub);
  }

  @Get('donante/puntos')
  @Protegido('donante')
  @ApiOperation({ summary: 'Donante: bodegas y puntos de acopio donde puede entregar' })
  puntos() {
    return this.service.puntosDonante();
  }

  @Post('donante/donaciones')
  @Protegido('donante')
  @ApiOperation({ summary: 'Donante: anunciar una donación (queda anunciada hasta que el Banco la reciba)' })
  anunciar(@UsuarioActual() u: UsuarioToken, @Body() dto: AnunciarDonacionDto) {
    return this.service.anunciarDonacion(u.sub, dto);
  }

  @Get('donante/aportes')
  @Protegido('donante')
  @ApiOperation({ summary: 'Donante: sus aportes en dinero' })
  aportes(@UsuarioActual() u: UsuarioToken) {
    return this.service.aportesDonante(u.sub);
  }

  @Get('donante/convenios')
  @Protegido('donante')
  @ApiOperation({ summary: 'Donante: sus convenios y versiones' })
  convenios(@UsuarioActual() u: UsuarioToken) {
    return this.service.conveniosDonante(u.sub);
  }

  @Get('organizacion/resumen')
  @Protegido('organizacion')
  @ApiOperation({ summary: 'Organización: estado de sus solicitudes y entregas recibidas' })
  resumenOrganizacion(@UsuarioActual() u: UsuarioToken) {
    return this.service.resumenOrganizacion(u.sub);
  }

  @Get('organizacion/entregas')
  @Protegido('organizacion')
  @ApiOperation({ summary: 'Organización: entregas recibidas con sus productos' })
  entregas(@UsuarioActual() u: UsuarioToken) {
    return this.service.entregasOrganizacion(u.sub);
  }
}

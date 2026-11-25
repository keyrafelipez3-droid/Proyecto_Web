import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PortalService } from './portal.service';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';

/** /api/mi/... — vistas propias del donante y de la organización (solo sus datos). */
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

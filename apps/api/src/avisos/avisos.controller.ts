import { Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { AvisosService } from './avisos.service';

@ApiTags('avisos')
@Controller('avisos')
export class AvisosController {
  constructor(private readonly service: AvisosService) {}

  @Get('mios')
  @Protegido('coordinador', 'voluntario', 'donante', 'organizacion')
  @ApiOperation({ summary: 'Mis avisos (los 50 más recientes) y cuántos no leí' })
  @ApiQuery({ name: 'noLeidos', required: false, enum: ['true', 'false'] })
  mios(@UsuarioActual() u: UsuarioToken, @Query('noLeidos') noLeidos?: string) {
    return this.service.mios(u.sub, noLeidos === 'true');
  }

  @Patch('leer-todos')
  @Protegido('coordinador', 'voluntario', 'donante', 'organizacion')
  @ApiOperation({ summary: 'Marcar todos mis avisos como leídos' })
  leerTodos(@UsuarioActual() u: UsuarioToken) {
    return this.service.leerTodos(u.sub);
  }

  @Patch(':id/leido')
  @Protegido('coordinador', 'voluntario', 'donante', 'organizacion')
  @ApiOperation({ summary: 'Marcar un aviso como leído' })
  leido(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() u: UsuarioToken) {
    return this.service.marcarLeido(u.sub, id);
  }
}

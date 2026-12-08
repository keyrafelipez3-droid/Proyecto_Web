import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { OrganizacionesService } from './organizaciones.service';
import { CreateOrganizacionDto } from './dto/create-organizacion.dto';
import { UpdateOrganizacionDto } from './dto/update-organizacion.dto';
import { ListarGeoQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

@ApiTags('organizaciones')
@Controller('organizaciones')
export class OrganizacionesController {
  constructor(private readonly service: OrganizacionesService) {}

  @Get()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Listar organizaciones (?q=texto&page=1&limit=20)' })
  @ApiQuery({ name: 'zona', required: false })
  listar(@Query() query: ListarGeoQueryDto,
    @Query('zona') zona?: string) {
    return this.service.listar({ ...query, zona });
  }

  @Get(':id')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Ver un registro de organizaciones' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Crear un registro de organizaciones' })
  crear(@Body() dto: CreateOrganizacionDto, @UsuarioActual() user: UsuarioToken) {
    return this.service.crear(dto, user.sub);
  }

  @Patch(':id')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Editar un registro de organizaciones' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateOrganizacionDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.editar(id, dto, user.sub);
  }

  @Patch(':id/desactivar')
  @Protegido('administrador', 'coordinador')
  @ApiOperation({ summary: 'Desactivar (estado = inactiva). No se borra.' })
  desactivar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() user: UsuarioToken) {
    return this.service.desactivar(id, user.sub);
  }
}

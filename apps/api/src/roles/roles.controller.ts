import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { RolesService } from './roles.service';
import { UpdateRolDto } from './dto/update-rol.dto';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';

/** Los 5 roles son fijos (los crea el seed): aquí solo se listan y se editan sus permisos. */
@ApiTags('roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly service: RolesService) {}

  @Get()
  @Protegido('administrador')
  @ApiOperation({ summary: 'Listar roles' })
  listar(@Query() query: ListarQueryDto) {
    return this.service.listar(query as any);
  }

  @Get(':id')
  @Protegido('administrador')
  @ApiOperation({ summary: 'Ver un rol' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Patch(':id')
  @Protegido('administrador')
  @ApiOperation({ summary: 'Editar los permisos de un rol' })
  editar(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateRolDto,
    @UsuarioActual() user: UsuarioToken,
  ) {
    return this.service.editar(id, dto, user.sub);
  }
}

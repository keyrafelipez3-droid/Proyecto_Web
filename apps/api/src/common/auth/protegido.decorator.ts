import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { RolNombre } from './roles';

/**
 * Atajo: protege la ruta con JWT + roles y lo documenta en Swagger.
 * @Protegido() = cualquier usuario con sesión; @Protegido('coordinador') = solo ese rol (y administrador).
 * Equivale a @UseGuards(JwtAuthGuard, RolesGuard) + @Roles(...) + @ApiBearerAuth().
 */
export function Protegido(...roles: RolNombre[]) {
  return applyDecorators(
    UseGuards(JwtAuthGuard, RolesGuard),
    Roles(...roles),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Sin token o token vencido' }),
    ApiForbiddenResponse({ description: 'El rol no tiene permiso' }),
  );
}

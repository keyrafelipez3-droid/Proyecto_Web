import { SetMetadata } from '@nestjs/common';
import { RolNombre } from './roles';

export const ROLES_KEY = 'roles';

/**
 * Indica qué roles pueden usar una ruta. El administrador siempre puede.
 * Uso: @Roles('administrador', 'coordinador')
 */
export const Roles = (...roles: RolNombre[]) => SetMetadata(ROLES_KEY, roles);

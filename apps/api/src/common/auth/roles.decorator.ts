import { SetMetadata } from '@nestjs/common';
import { RolNombre } from './roles';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: RolNombre[]) => SetMetadata(ROLES_KEY, roles);

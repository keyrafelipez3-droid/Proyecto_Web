import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorator';
import { RolNombre, UsuarioToken } from './roles';

/** Revisa que el rol del usuario esté en @Roles(...). Responde 403 si no. Va después de JwtAuthGuard. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const permitidos = this.reflector.getAllAndOverride<RolNombre[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!permitidos || permitidos.length === 0) return true;
    const user: UsuarioToken | undefined = context.switchToHttp().getRequest().user;
    if (user && (user.rol === 'administrador' || permitidos.includes(user.rol))) return true;
    throw new ForbiddenException('Tu rol no tiene permiso para esta acción');
  }
}

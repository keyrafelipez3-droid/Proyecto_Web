import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsuarioToken } from './roles';

/** Exige un token válido en la cabecera Authorization: Bearer <token>. Responde 401 si falta. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const header: string | undefined = req.headers?.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Debes iniciar sesión (falta el token)');
    }
    try {
      req.user = this.jwt.verify<UsuarioToken>(header.slice(7));
      return true;
    } catch {
      throw new UnauthorizedException('El token no es válido o ya venció');
    }
  }
}

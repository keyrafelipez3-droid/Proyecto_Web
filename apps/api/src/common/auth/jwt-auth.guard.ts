import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { RolNombre, UsuarioToken } from './roles';

/**
 * Exige un token válido en la cabecera Authorization: Bearer <token>. Responde 401 si falta.
 * Además consulta el usuario en cada petición: si fue desactivado o le cambiaron el rol,
 * el cambio rige de inmediato (no hay que esperar a que venza el token).
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const header: string | undefined = req.headers?.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Debes iniciar sesión (falta el token)');
    }
    let token: UsuarioToken;
    try {
      token = this.jwt.verify<UsuarioToken>(header.slice(7));
    } catch {
      throw new UnauthorizedException('El token no es válido o ya venció');
    }
    if (!Types.ObjectId.isValid(token.sub)) throw new UnauthorizedException('El token no es válido');
    const [usuario] = await this.connection
      .collection('usuarios')
      .aggregate([
        { $match: { _id: new Types.ObjectId(token.sub) } },
        { $lookup: { from: 'roles', localField: 'rolId', foreignField: '_id', as: 'rol' } },
        { $project: { estado: 1, nombre: 1, email: 1, rol: { $arrayElemAt: ['$rol.nombre', 0] } } },
      ])
      .toArray();
    if (!usuario || usuario.estado !== 'activo') {
      throw new UnauthorizedException('Tu cuenta ya no está activa. Habla con el administrador.');
    }
    req.user = {
      sub: token.sub,
      email: usuario.email,
      nombre: usuario.nombre,
      rol: usuario.rol as RolNombre,
    } satisfies UsuarioToken;
    return true;
  }
}

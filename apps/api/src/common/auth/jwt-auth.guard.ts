import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { SIN_TERMINOS_KEY, VERSION_TERMINOS } from '../terminos';
import { JwtService } from '@nestjs/jwt';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { RolNombre, UsuarioToken } from './roles';
import { contexto } from '../contexto';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    @InjectConnection() private readonly connection: Connection,
    private readonly reflector: Reflector,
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
        { $project: { estado: 1, nombre: 1, email: 1, terminosVersion: 1, rol: { $arrayElemAt: ['$rol.nombre', 0] } } },
      ])
      .toArray();
    if (!usuario || usuario.estado !== 'activo') {
      throw new UnauthorizedException('Tu cuenta ya no está activa. Habla con el administrador.');
    }
    const sinTerminos = this.reflector.getAllAndOverride<boolean>(SIN_TERMINOS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!sinTerminos && usuario.terminosVersion !== VERSION_TERMINOS) {
      throw new ForbiddenException('Debes aceptar los términos y condiciones vigentes para continuar');
    }
    req.user = {
      sub: token.sub,
      email: usuario.email,
      nombre: usuario.nombre,
      rol: usuario.rol as RolNombre,
    } satisfies UsuarioToken;
    const store = contexto.getStore();
    if (store) store.usuarioId = token.sub;
    return true;
  }
}

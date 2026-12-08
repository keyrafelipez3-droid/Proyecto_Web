import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsuariosService } from '../usuarios/usuarios.service';
import { RolesService } from '../roles/roles.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { LoginDto } from './dto/login.dto';
import { RegistroDto } from '../usuarios/dto/create-usuario.dto';
import { RolNombre, UsuarioToken } from '../common/auth/roles';
import { VERSION_TERMINOS } from '../common/terminos';

const HASH_FALSO = bcrypt.hashSync('contraseña-que-nadie-usa', 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarios: UsuariosService,
    private readonly roles: RolesService,
    private readonly jwt: JwtService,
    private readonly bitacora: BitacoraService,
  ) {}

  async login(dto: LoginDto) {
    const usuario = await this.usuarios.buscarParaLogin(dto.email);
    // Se compara siempre contra un hash (aunque el email no exista) para que el tiempo de respuesta
    // no revele qué correos están registrados (enumeración de usuarios, OWASP API2).
    const valida = await bcrypt.compare(dto.password, usuario?.password ?? HASH_FALSO);
    if (!usuario || !valida) {
      throw new UnauthorizedException('Email o contraseña incorrectos');
    }
    if (usuario.estado === 'pendiente') {
      throw new ForbiddenException('Tu cuenta todavía no fue aprobada por el Banco de Alimentos');
    }
    if (usuario.estado === 'inactivo') {
      throw new ForbiddenException('Tu cuenta está desactivada');
    }
    const payload: UsuarioToken = {
      sub: String(usuario._id),
      email: usuario.email,
      nombre: usuario.nombre,
      rol: usuario.rolId?.nombre as RolNombre,
    };
    await this.bitacora.registrar(usuario._id, 'login', 'usuarios', usuario._id);
    return {
      access_token: this.jwt.sign(payload),
      usuario: {
        _id: payload.sub,
        nombre: payload.nombre,
        email: payload.email,
        rol: payload.rol,
        terminosPendientes: usuario.terminosVersion !== VERSION_TERMINOS,
      },
    };
  }

  async registro(dto: RegistroDto) {
    const rol = await this.roles.buscarPorNombre(dto.rol);
    const { rol: _r, aceptaPrivacidad: _a, aceptaTerminos: _t, ...datos } = dto;
    const creado = await this.usuarios.crear({ ...datos, rolId: String(rol._id), estado: 'pendiente' });
    await this.usuarios.registrarConsentimiento(String((creado as any)._id));
    return {
      mensaje: 'Cuenta creada. Un coordinador debe aprobarla antes de que puedas entrar.',
      usuario: creado,
    };
  }
}

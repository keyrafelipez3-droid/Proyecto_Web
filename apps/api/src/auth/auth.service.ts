import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsuariosService } from '../usuarios/usuarios.service';
import { RolesService } from '../roles/roles.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { LoginDto } from './dto/login.dto';
import { ConfigService } from '@nestjs/config';
import { AvisosService } from '../avisos/avisos.service';
import { CorreoService } from '../avisos/correo.service';
import { verificarTotp } from '../common/totp';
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
    private readonly avisos: AvisosService,
    private readonly correo: CorreoService,
    private readonly config: ConfigService,
  ) {}

  private enlaceWeb(token: string) {
    const web = (this.config.get<string>('WEB_URL') || 'https://bab-web-five.vercel.app').replace(/\/$/, '');
    return `${web}/restablecer?token=${token}`;
  }

  /** Siempre responde lo mismo, exista o no el correo, para no revelar quién tiene cuenta. */
  async olvide(email: string) {
    const mensaje = { mensaje: 'Si el correo está registrado, en unos minutos llegará un enlace para elegir una nueva contraseña. Revisa también la carpeta de spam.' };
    const u = await this.usuarios.buscarParaLogin(email);
    if (!u || u.estado !== 'activo') return mensaje;
    if (!this.correo.configurado) {
      // Sin servicio de correo el enlace lo genera el administrador desde Usuarios.
      return { mensaje: 'El envío de correos no está activo todavía: pide al administrador del Banco de Alimentos un enlace para cambiar tu contraseña.' };
    }
    const token = await this.usuarios.crearEnlaceRestablecer(String(u._id));
    await this.correo.enviar(
      u.email,
      'Cambia tu contraseña',
      'Pediste cambiar tu contraseña del sistema del Banco de Alimentos. El enlace sirve una sola vez y vence en 30 minutos. Si no fuiste tú, ignora este correo.',
      this.enlaceWeb(token),
    );
    return mensaje;
  }

  /** Para el administrador: enlace que entrega en persona o por WhatsApp cuando no hay correo configurado. */
  async enlaceParaUsuario(usuarioId: string, adminId: string) {
    const token = await this.usuarios.crearEnlaceRestablecer(usuarioId);
    await this.bitacora.registrar(adminId, 'restablecer-clave', 'usuarios', usuarioId, undefined, { detalle: 'El administrador generó un enlace para cambiar la contraseña' });
    return { enlace: this.enlaceWeb(token), vence: new Date(Date.now() + 30 * 60_000) };
  }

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
    if (usuario.totpActivo) {
      if (!dto.codigo) return { requiereCodigo: true, mensaje: 'Escribe el código de 6 dígitos de tu aplicación de autenticación' };
      if (!usuario.totpSecreto || !verificarTotp(usuario.totpSecreto, dto.codigo)) {
        throw new UnauthorizedException('El código de verificación no es correcto');
      }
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
        foto: usuario.foto ?? null,
        terminosPendientes: usuario.terminosVersion !== VERSION_TERMINOS,
        dosPasos: Boolean(usuario.totpActivo),
      },
    };
  }

  async registro(dto: RegistroDto) {
    const rol = await this.roles.buscarPorNombre(dto.rol);
    const { rol: _r, aceptaPrivacidad: _a, aceptaTerminos: _t, ...datos } = dto;
    const creado = await this.usuarios.crear({ ...datos, rolId: String(rol._id), estado: 'pendiente' });
    await this.usuarios.registrarConsentimiento(String((creado as any)._id));
    await this.avisos.aRoles([], {
      titulo: 'Cuenta nueva por aprobar',
      texto: `${dto.nombre} se registró como ${dto.rol}. Revisa sus datos y aprueba o rechaza la cuenta.`,
      enlace: '/usuarios',
      correo: true,
    });
    return {
      mensaje: 'Cuenta creada. Un coordinador debe aprobarla antes de que puedas entrar.',
      usuario: creado,
    };
  }
}

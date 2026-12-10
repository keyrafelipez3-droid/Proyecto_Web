import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { Aviso } from './schemas/aviso.schema';
import { CorreoService } from './correo.service';

export interface NuevoAviso {
  titulo: string;
  texto: string;
  enlace?: string;
  tipo?: 'info' | 'atencion' | 'peligro';
  /** false = solo en el sistema, sin correo (avisos menores) */
  correo?: boolean;
}

type Id = string | Types.ObjectId;

@Injectable()
export class AvisosService {
  constructor(
    @InjectModel(Aviso.name) private readonly model: Model<Aviso>,
    @InjectConnection() private readonly connection: Connection,
    private readonly correo: CorreoService,
  ) {}

  /** Avisa a usuarios concretos (activos): campana en el sistema y, si hay servicio, correo. Nunca lanza error. */
  async aUsuarios(ids: Id[], aviso: NuevoAviso) {
    const unicos = [...new Set(ids.filter(Boolean).map(String))].filter((i) => Types.ObjectId.isValid(i));
    if (!unicos.length) return 0;
    const usuarios = await this.connection
      .collection('usuarios')
      .find({ _id: { $in: unicos.map((i) => new Types.ObjectId(i)) }, estado: 'activo' })
      .project({ email: 1 })
      .toArray();
    await Promise.all(
      usuarios.map(async (u) => {
        const estado = aviso.correo === false ? undefined : await this.correo.enviar(u.email, aviso.titulo, aviso.texto, aviso.enlace);
        await this.model.create({ usuarioId: u._id, titulo: aviso.titulo, texto: aviso.texto, enlace: aviso.enlace, tipo: aviso.tipo ?? 'info', correo: estado });
      }),
    );
    return usuarios.length;
  }

  /** Avisa a todos los usuarios activos de esos roles (el administrador siempre recibe lo de gestión). */
  async aRoles(roles: string[], aviso: NuevoAviso) {
    const ids = await this.connection.collection('roles').find({ nombre: { $in: [...roles, 'administrador'] } }).project({ _id: 1 }).toArray();
    const usuarios = await this.connection
      .collection('usuarios')
      .find({ rolId: { $in: ids.map((r) => r._id) }, estado: 'activo' })
      .project({ _id: 1 })
      .toArray();
    return this.aUsuarios(usuarios.map((u) => u._id as Types.ObjectId), aviso);
  }

  /** Avisa a la cuenta de una organización beneficiaria (si tiene usuario). */
  async aOrganizacion(organizacionId: Id | undefined | null, aviso: NuevoAviso) {
    if (!organizacionId) return 0;
    const o = await this.connection.collection('organizaciones').findOne({ _id: new Types.ObjectId(String(organizacionId)) });
    return o?.usuarioId ? this.aUsuarios([o.usuarioId], aviso) : 0;
  }

  async aDonante(donanteId: Id | undefined | null, aviso: NuevoAviso) {
    if (!donanteId) return 0;
    const d = await this.connection.collection('donantes').findOne({ _id: new Types.ObjectId(String(donanteId)) });
    return d?.usuarioId ? this.aUsuarios([d.usuarioId], aviso) : 0;
  }

  async mios(usuarioId: string, soloNoLeidos = false) {
    const filtro: Record<string, unknown> = { usuarioId: new Types.ObjectId(usuarioId) };
    if (soloNoLeidos) filtro.leido = false;
    const [data, noLeidos] = await Promise.all([
      this.model.find(filtro).sort({ createdAt: -1 }).limit(50).lean(),
      this.model.countDocuments({ usuarioId: new Types.ObjectId(usuarioId), leido: false }),
    ]);
    return { data, noLeidos, correoConfigurado: this.correo.configurado };
  }

  async marcarLeido(usuarioId: string, id: string) {
    await this.model.updateOne({ _id: new Types.ObjectId(id), usuarioId: new Types.ObjectId(usuarioId) }, { $set: { leido: true } });
    return { ok: true };
  }

  async leerTodos(usuarioId: string) {
    const r = await this.model.updateMany({ usuarioId: new Types.ObjectId(usuarioId), leido: false }, { $set: { leido: true } });
    return { marcados: r.modifiedCount };
  }

  /** Limpieza: los avisos leídos de más de un año se borran (no son registros de gestión). */
  limpiarViejos() {
    return this.model.deleteMany({ leido: true, createdAt: { $lt: new Date(Date.now() - 365 * 86400000) } });
  }
}

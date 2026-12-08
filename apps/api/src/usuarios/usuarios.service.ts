import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { createHash } from 'crypto';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Usuario } from './schemas/usuario.schema';
import { AceptarTerminosDto, CreateUsuarioDto, UpdateUsuarioDto } from './dto/create-usuario.dto';
import { FirmaTerminos } from './schemas/firma-terminos.schema';
import { VERSION_TERMINOS } from '../common/terminos';

@Injectable()
export class UsuariosService extends BaseCrudService<Usuario> {
  protected readonly tabla = 'usuarios';
  protected camposBusqueda = ['nombre', 'email'];
  protected desactivacion = { estado: 'inactivo' };
  protected populate = [{ path: 'rolId', select: 'nombre' }];
  protected filtrosPermitidos = ['rolId'];
  protected referencias: Referencia[] = [{ campo: 'rolId', coleccion: 'roles', etiqueta: 'El rol' }];

  constructor(
    @InjectModel(Usuario.name) model: Model<Usuario>,
    bitacora: BitacoraService,
    @InjectModel(FirmaTerminos.name) private readonly firmas: Model<FirmaTerminos>,
  ) {
    super(model, bitacora);
  }

  async crear(dto: CreateUsuarioDto, usuarioId?: string): Promise<Usuario> {
    const email = dto.email.toLowerCase().trim();
    if (await this.model.exists({ email })) {
      throw new ConflictException('Ya existe un usuario con ese email');
    }
    const creado = await super.crear(
      { ...dto, email, password: await bcrypt.hash(dto.password, 10), rolId: new Types.ObjectId(dto.rolId) },
      usuarioId,
    );
    const { password: _omit, ...sinPassword } = creado as Usuario & { password?: string };
    return sinPassword as Usuario;
  }

  async editar(id: string, dto: UpdateUsuarioDto, usuarioId?: string): Promise<Usuario> {
    if (id === usuarioId && ((dto.estado && dto.estado !== 'activo') || dto.rolId)) {
      throw new BadRequestException('No puedes cambiar tu propio rol ni desactivar tu propia cuenta');
    }
    const cambios: Record<string, unknown> = { ...dto };
    if (dto.password) cambios.password = await bcrypt.hash(dto.password, 10);
    if (dto.email) {
      cambios.email = dto.email.toLowerCase().trim();
      const otro = await this.model.findOne({ email: cambios.email, _id: { $ne: id } });
      if (otro) throw new ConflictException('Ya existe un usuario con ese email');
    }
    if (dto.rolId) cambios.rolId = new Types.ObjectId(dto.rolId);
    if ((dto.estado && dto.estado !== 'activo') || dto.rolId) await this.impedirQuedarSinAdministrador(id, dto.rolId);
    return super.editar(id, cambios, usuarioId);
  }

  async desactivar(id: string, usuarioId?: string): Promise<Usuario> {
    if (id === usuarioId) throw new BadRequestException('No puedes desactivar tu propia cuenta');
    await this.impedirQuedarSinAdministrador(id);
    return super.desactivar(id, usuarioId);
  }

  /** Siempre debe quedar al menos un administrador activo: si no, nadie puede aprobar cuentas. */
  private async impedirQuedarSinAdministrador(id: string, nuevoRolId?: string) {
    const rolAdmin = await this.model.db.collection('roles').findOne({ nombre: 'administrador' });
    if (!rolAdmin || (nuevoRolId && String(nuevoRolId) === String(rolAdmin._id))) return;
    const usuario = await this.model.findById(id).lean();
    if (!usuario || String(usuario.rolId) !== String(rolAdmin._id) || usuario.estado !== 'activo') return;
    const otros = await this.model.countDocuments({ _id: { $ne: usuario._id }, rolId: rolAdmin._id, estado: 'activo' });
    if (otros === 0) throw new BadRequestException('Es el único administrador activo: crea o activa otro antes de quitarle el rol');
  }

  /**
   * Al registrarse se guarda el consentimiento del aviso de privacidad. Los términos se firman
   * al entrar por primera vez (pantalla de firma), así queda la constancia firmada de cada cuenta.
   */
  registrarConsentimiento(id: string) {
    return this.model.updateOne({ _id: id }, { $set: { fechaConsentimiento: new Date() } });
  }

  async aceptarTerminos(usuarioId: string, dto: AceptarTerminosDto, origen: { ip?: string; dispositivo?: string } = {}) {
    if (dto.version !== VERSION_TERMINOS) {
      throw new BadRequestException('Los términos cambiaron: recarga la página y léelos de nuevo');
    }
    const png = Buffer.from(dto.firma.slice(dto.firma.indexOf(',') + 1), 'base64');
    const esPng = png.length > 8 && png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (!esPng || png.length > 300_000) throw new BadRequestException('La firma no es una imagen válida: dibújala de nuevo');

    const [u] = await this.model.aggregate([
      { $match: { _id: new Types.ObjectId(usuarioId) } },
      { $lookup: { from: 'roles', localField: 'rolId', foreignField: '_id', as: 'r' } },
      { $project: { nombre: 1, email: 1, rol: { $arrayElemAt: ['$r.nombre', 0] } } },
    ]);
    if (!u) throw new NotFoundException('Usuario no encontrado');
    const ahora = new Date();
    await this.firmas.create({
      usuarioId: u._id,
      nombreCuenta: u.nombre,
      email: u.email,
      rol: u.rol ?? 'sin rol',
      nombreFirma: dto.nombreFirma.trim(),
      documento: dto.documento?.trim() || undefined,
      firma: dto.firma,
      version: dto.version,
      ip: origen.ip,
      dispositivo: origen.dispositivo?.slice(0, 200),
    });
    await this.model.updateOne({ _id: usuarioId }, { $set: { terminosVersion: dto.version, fechaTerminos: ahora } });
    await this.bitacora.registrar(usuarioId, 'editar', this.tabla, usuarioId);
    return { mensaje: 'Términos firmados y aceptados', terminosVersion: dto.version };
  }

  /** Lista de firmas para el administrador (sin la imagen, que se pide aparte) */
  async listarFirmas(q: { buscar?: string; version?: string; rol?: string; page?: number; limit?: number }) {
    const filtro: Record<string, unknown> = {};
    if (q.version) filtro.version = q.version;
    if (q.rol) filtro.rol = q.rol;
    if (q.buscar?.trim()) {
      const re = new RegExp(q.buscar.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filtro.$or = [{ nombreFirma: re }, { nombreCuenta: re }, { email: re }, { documento: re }];
    }
    const limit = Math.min(Math.max(Number(q.limit) || 20, 1), 100);
    const page = Math.max(Number(q.page) || 1, 1);
    const [data, total, cuentas, firmaron] = await Promise.all([
      this.firmas.find(filtro).sort({ fecha: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      this.firmas.countDocuments(filtro),
      this.model.countDocuments({ estado: 'activo' }),
      this.model.countDocuments({ estado: 'activo', terminosVersion: VERSION_TERMINOS }),
    ]);
    return { data, total, page, limit, version: VERSION_TERMINOS, resumen: { cuentasActivas: cuentas, firmaronVigente: firmaron } };
  }

  /**
   * Código de verificación de la constancia: resumen SHA-256 de la firma y sus datos. Si alguien
   * altera el PDF, el código ya no coincide con el que muestra el sistema para esa firma.
   */
  private codigo(f: { _id: unknown; nombreFirma: string; documento?: string; version: string; fecha?: Date; firma: string; email: string }) {
    const datos = [String(f._id), f.nombreFirma, f.documento ?? '', f.version, f.fecha?.toISOString() ?? '', f.email, f.firma].join('|');
    return createHash('sha256').update(datos).digest('hex').slice(0, 20).toUpperCase().match(/.{4}/g)!.join('-');
  }

  async verFirma(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Firma no encontrada');
    const f = await this.firmas.findById(id).select('+firma').lean();
    if (!f) throw new NotFoundException('Firma no encontrada');
    return { ...f, codigo: this.codigo(f) };
  }

  /** La última firma de la propia cuenta, para descargar su copia del contrato */
  async miFirma(usuarioId: string) {
    const f = await this.firmas.findOne({ usuarioId: new Types.ObjectId(usuarioId) }).sort({ fecha: -1 }).select('+firma').lean();
    if (!f) throw new NotFoundException('Todavía no firmaste los términos');
    return { ...f, codigo: this.codigo(f) };
  }

  async cambiarClave(usuarioId: string, actual: string, nueva: string) {
    const u = await this.model.findById(usuarioId).select('+password');
    if (!u || !(await bcrypt.compare(actual, u.password))) {
      throw new BadRequestException('La contraseña actual no es correcta');
    }
    if (await bcrypt.compare(nueva, u.password)) {
      throw new BadRequestException('La nueva contraseña debe ser distinta de la actual');
    }
    u.password = await bcrypt.hash(nueva, 10);
    await u.save();
    await this.bitacora.registrar(usuarioId, 'editar', this.tabla, usuarioId);
    return { mensaje: 'Contraseña actualizada' };
  }

  buscarParaLogin(email: string) {
    return this.model
      .findOne({ email: email.toLowerCase().trim() })
      .select('+password')
      .populate<{ rolId: { _id: Types.ObjectId; nombre: string } }>('rolId', 'nombre')
      .lean();
  }
}

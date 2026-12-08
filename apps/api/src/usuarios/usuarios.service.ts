import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Usuario } from './schemas/usuario.schema';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/create-usuario.dto';
import { VERSION_TERMINOS } from '../common/terminos';

@Injectable()
export class UsuariosService extends BaseCrudService<Usuario> {
  protected readonly tabla = 'usuarios';
  protected camposBusqueda = ['nombre', 'email'];
  protected desactivacion = { estado: 'inactivo' };
  protected populate = [{ path: 'rolId', select: 'nombre' }];
  protected filtrosPermitidos = ['rolId'];

  constructor(@InjectModel(Usuario.name) model: Model<Usuario>, bitacora: BitacoraService) {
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
    return super.editar(id, cambios, usuarioId);
  }

  async desactivar(id: string, usuarioId?: string): Promise<Usuario> {
    if (id === usuarioId) throw new BadRequestException('No puedes desactivar tu propia cuenta');
    return super.desactivar(id, usuarioId);
  }

  registrarConsentimiento(id: string) {
    const ahora = new Date();
    return this.model.updateOne(
      { _id: id },
      { $set: { fechaConsentimiento: ahora, terminosVersion: VERSION_TERMINOS, fechaTerminos: ahora } },
    );
  }

  async aceptarTerminos(usuarioId: string, version: string) {
    if (version !== VERSION_TERMINOS) {
      throw new BadRequestException('Los términos cambiaron: recarga la página y léelos de nuevo');
    }
    await this.model.updateOne({ _id: usuarioId }, { $set: { terminosVersion: version, fechaTerminos: new Date() } });
    await this.bitacora.registrar(usuarioId, 'editar', this.tabla, usuarioId);
    return { mensaje: 'Términos aceptados', terminosVersion: version };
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

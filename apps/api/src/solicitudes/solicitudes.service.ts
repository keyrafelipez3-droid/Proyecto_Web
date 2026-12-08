import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { AvisosService } from '../avisos/avisos.service';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { ListarQueryDto, Pagina } from '../common/dto/listar-query.dto';
import { UsuarioToken } from '../common/auth/roles';
import { Solicitud } from './schemas/solicitud.schema';
import { CreateSolicitudDto, UpdateSolicitudDto } from './dto/create-solicitud.dto';
import { hoyLocal } from '../common/fechas';

@Injectable()
export class SolicitudesService extends BaseCrudService<Solicitud> {
  protected readonly tabla = 'solicitudes';
  protected camposBusqueda = ['observaciones'];
  protected desactivacion = { estado: 'cancelada' };
  protected populate = [
    { path: 'organizacionId', select: 'nombre tipo zona personasAtendidas' },
    { path: 'emergenciaId', select: 'tipo zona afectados' },
    { path: 'productos.productoId', select: 'nombre unidad' },
    { path: 'solicitadoPor', select: 'nombre' },
  ];
  protected filtrosPermitidos = ['organizacionId', 'emergenciaId', 'prioridad'];
  protected referencias: Referencia[] = [{ campo: 'productos.productoId', coleccion: 'productos', etiqueta: 'Un producto de la solicitud' }];

  constructor(
    @InjectModel(Solicitud.name) model: Model<Solicitud>,
    bitacora: BitacoraService,
    @InjectConnection() private readonly connection: Connection,
    private readonly avisos: AvisosService,
  ) {
    super(model, bitacora);
  }

  private async organizacionDelUsuario(usuarioId: string) {
    const org = await this.connection
      .collection('organizaciones')
      .findOne({ usuarioId: new Types.ObjectId(usuarioId) });
    if (!org) throw new ForbiddenException('Tu usuario no está vinculado a ninguna organización');
    return org;
  }

  async listarPara(query: ListarQueryDto & Record<string, unknown>, user: UsuarioToken): Promise<Pagina<Solicitud>> {
    if (user.rol === 'organizacion') {
      const org = await this.organizacionDelUsuario(user.sub);
      return this.listar({ ...query, organizacionId: String(org._id) });
    }
    return this.listar(query);
  }

  async verPara(id: string, user: UsuarioToken) {
    const sol = (await this.buscarPorId(id)) as Solicitud & { organizacionId?: { _id: Types.ObjectId } };
    if (user.rol === 'organizacion') {
      const org = await this.organizacionDelUsuario(user.sub);
      if (String(sol.organizacionId?._id) !== String(org._id)) throw new ForbiddenException('No es una solicitud de tu organización');
    }
    return sol;
  }

  async crearPara(dto: CreateSolicitudDto, user: UsuarioToken): Promise<Solicitud> {
    if (user.rol === 'organizacion') {
      const org = await this.organizacionDelUsuario(user.sub);
      dto = { ...dto, organizacionId: String(org._id), emergenciaId: undefined };
    }
    if (Boolean(dto.organizacionId) === Boolean(dto.emergenciaId)) {
      throw new BadRequestException('Indica una organización o una emergencia (solo una de las dos)');
    }
    let prioridad = dto.prioridad;
    if (dto.organizacionId) {
      const org = await this.connection
        .collection('organizaciones')
        .findOne({ _id: new Types.ObjectId(dto.organizacionId) });
      if (!org) throw new NotFoundException('La organización no existe');
      if (org.estado !== 'verificada') {
        throw new BadRequestException('Solo las organizaciones verificadas pueden pedir alimentos');
      }
    } else {
      const em = await this.connection
        .collection('emergencias')
        .findOne({ _id: new Types.ObjectId(dto.emergenciaId) });
      if (!em) throw new NotFoundException('La emergencia no existe');
      if (em.estado !== 'activa') throw new BadRequestException('La emergencia ya está cerrada');
      prioridad = prioridad ?? 'urgente';
    }
    this.sinDuplicados(dto.productos);
    this.fechaValida(dto.fechaRequerida);
    const creada = await this.crear(
      {
        ...dto,
        prioridad: prioridad ?? 'media',
        estado: 'pendiente',
        productos: dto.productos.map((p) => ({ ...p, entregado: 0 })),
        solicitadoPor: new Types.ObjectId(user.sub),
      },
      user.sub,
    );
    if (user.rol === 'organizacion') {
      await this.avisos.aRoles(['coordinador'], {
        titulo: 'Nueva solicitud de alimentos',
        texto: `Una organización pidió ${dto.productos.length} producto(s) con prioridad ${prioridad ?? 'media'}. Revísala para aprobarla o rechazarla.`,
        enlace: `/solicitudes/${(creada as { _id?: unknown })._id}`,
        tipo: prioridad === 'urgente' || prioridad === 'alta' ? 'atencion' : 'info',
      });
    }
    return creada;
  }

  private fechaValida(fecha?: string) {
    if (fecha && fecha.slice(0, 10) < hoyLocal()) {
      throw new BadRequestException('La fecha en que se necesita no puede ser pasada');
    }
  }

  private sinDuplicados(productos: { productoId: string }[]) {
    const ids = productos.map((p) => p.productoId);
    if (new Set(ids).size !== ids.length) {
      throw new BadRequestException('Un producto aparece dos veces en la solicitud: suma las cantidades en una sola fila');
    }
  }

  async editarPara(id: string, dto: UpdateSolicitudDto, user: UsuarioToken) {
    const actual = await this.model.findById(id).lean();
    if (!actual) throw new NotFoundException(`No existe la solicitud ${id}`);
    if (actual.estado !== 'pendiente') {
      throw new BadRequestException('Solo se puede editar una solicitud pendiente');
    }
    if (user.rol === 'organizacion') {
      const org = await this.organizacionDelUsuario(user.sub);
      if (String(actual.organizacionId) !== String(org._id)) throw new ForbiddenException('No es una solicitud de tu organización');
    }
    const cambios: Record<string, unknown> = { ...dto };
    if (dto.productos) {
      this.sinDuplicados(dto.productos);
      cambios.productos = dto.productos.map((p) => ({ ...p, entregado: 0 }));
    }
    this.fechaValida(dto.fechaRequerida);
    return this.editar(id, cambios, user.sub);
  }

  private async cambiarEstado(id: string, desde: string[], a: string, usuarioId: string, extra: object = {}, accion: 'aprobar' | 'rechazar' | 'editar' = 'editar') {
    const sol = await this.model.findOneAndUpdate(
      { _id: id, estado: { $in: desde } },
      { $set: { estado: a, revisadoPor: new Types.ObjectId(usuarioId), ...extra } },
      { new: true },
    );
    if (!sol) {
      const existe = await this.model.findById(id).lean();
      if (!existe) throw new NotFoundException(`No existe la solicitud ${id}`);
      throw new BadRequestException(`La solicitud está ${existe.estado}: no se puede pasar a ${a}`);
    }
    await this.bitacora.registrar(usuarioId, accion, this.tabla, id, undefined, { cambios: [{ campo: 'estado', antes: desde.join(' o '), despues: a }] });
    return sol.toObject();
  }

  async aprobar(id: string, usuarioId: string) {
    const actual = await this.model.findById(id).lean();
    if (actual?.organizacionId) {
      // GFN Estándar 7: se entrega solo a organizaciones calificadas (verificadas y con su visita al día)
      const org = await this.connection.collection('organizaciones').findOne({ _id: actual.organizacionId });
      if (org && org.estado !== 'verificada') {
        throw new BadRequestException('La organización ya no está verificada (inactiva o suspendida tras una visita): no se puede aprobar');
      }
    }
    const sol = await this.cambiarEstado(id, ['pendiente'], 'aprobada', usuarioId, {}, 'aprobar');
    await this.avisos.aOrganizacion(sol.organizacionId, {
      titulo: 'Tu solicitud fue aprobada',
      texto: 'El Banco de Alimentos aprobó tu pedido. Te avisaremos cuando la entrega esté lista.',
      enlace: `/solicitudes/${id}`,
    });
    return sol;
  }

  async rechazar(id: string, motivo: string, usuarioId: string) {
    const sol = await this.cambiarEstado(id, ['pendiente', 'aprobada'], 'rechazada', usuarioId, { motivoRechazo: motivo }, 'rechazar');
    await this.avisos.aOrganizacion(sol.organizacionId, {
      titulo: 'Tu solicitud fue rechazada',
      texto: `Motivo: ${motivo}`,
      enlace: `/solicitudes/${id}`,
      tipo: 'atencion',
    });
    return sol;
  }

  async cancelar(id: string, user: UsuarioToken) {
    if (user.rol === 'organizacion') await this.verPara(id, user);
    return this.cambiarEstado(id, ['pendiente', 'aprobada'], 'cancelada', user.sub);
  }
}

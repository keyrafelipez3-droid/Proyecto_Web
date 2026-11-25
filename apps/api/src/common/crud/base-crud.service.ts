import { NotFoundException } from '@nestjs/common';
import { FilterQuery, Model, PopulateOptions, Types } from 'mongoose';
import { BitacoraService } from '../../bitacora/bitacora.service';
import { ListarQueryDto, Pagina } from '../dto/listar-query.dto';

/** Escapa un texto para usarlo dentro de una expresión regular. */
export function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Servicio base con el CRUD estándar de la guía (sección 5):
 * listar con búsqueda y página, ver uno, crear, editar y desactivar (nunca se borra).
 * Cada crear/editar/desactivar deja una fila en la bitácora.
 *
 * Cada módulo lo extiende y solo define su tabla, sus campos de búsqueda y,
 * si hace falta, reglas propias (sobrescribiendo crear/editar).
 */
export abstract class BaseCrudService<T> {
  /** Nombre de la colección (se guarda en la bitácora). */
  protected abstract readonly tabla: string;
  /** Campos donde busca el parámetro ?q= */
  protected camposBusqueda: string[] = ['nombre'];
  /** Qué cambia al "desactivar". Por defecto activo: false. */
  protected desactivacion: Record<string, unknown> = { activo: false };
  /** Referencias que se rellenan al listar y ver uno. */
  protected populate: PopulateOptions[] = [];
  /** Filtros directos permitidos en el listado (además de q, activo, estado, tipo). */
  protected filtrosPermitidos: string[] = [];

  protected constructor(
    protected readonly model: Model<T>,
    protected readonly bitacora: BitacoraService,
  ) {}

  protected construirFiltro(query: ListarQueryDto & Record<string, unknown>): FilterQuery<T> {
    const filtro: Record<string, unknown> = {};
    if (query.q && this.camposBusqueda.length) {
      const re = new RegExp(escaparRegex(query.q.trim()), 'i');
      filtro.$or = this.camposBusqueda.map((campo) => ({ [campo]: re }));
    }
    if (query.activo !== undefined && this.model.schema.path('activo')) {
      filtro.activo = query.activo === 'true';
    }
    if (query.estado && this.model.schema.path('estado')) filtro.estado = query.estado;
    if (query.tipo && this.model.schema.path('tipo')) filtro.tipo = query.tipo;
    for (const campo of this.filtrosPermitidos) {
      const valor = query[campo];
      if (typeof valor === 'string' && valor !== '') {
        filtro[campo] = Types.ObjectId.isValid(valor) && campo.endsWith('Id')
          ? new Types.ObjectId(valor)
          : valor;
      }
    }
    return filtro as FilterQuery<T>;
  }

  async listar(query: ListarQueryDto & Record<string, unknown>): Promise<Pagina<T>> {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;
    const filtro = this.construirFiltro(query);
    const [data, total] = await Promise.all([
      this.model
        .find(filtro)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate(this.populate)
        .lean(),
      this.model.countDocuments(filtro),
    ]);
    return { data: data as T[], total, page, limit };
  }

  async buscarPorId(id: string): Promise<T> {
    const doc = await this.model.findById(id).populate(this.populate).lean();
    if (!doc) throw new NotFoundException(`No existe el registro ${id} en ${this.tabla}`);
    return doc as T;
  }

  async crear(dto: Partial<T> | object, usuarioId?: string): Promise<T> {
    const doc = await this.model.create(dto as any);
    await this.bitacora.registrar(usuarioId, 'crear', this.tabla, doc._id as Types.ObjectId);
    return doc.toObject() as T;
  }

  async editar(id: string, dto: Partial<T> | object, usuarioId?: string): Promise<T> {
    const doc = await this.model
      .findByIdAndUpdate(id, { $set: dto }, { new: true, runValidators: true })
      .lean();
    if (!doc) throw new NotFoundException(`No existe el registro ${id} en ${this.tabla}`);
    await this.bitacora.registrar(usuarioId, 'editar', this.tabla, id);
    return doc as T;
  }

  async desactivar(id: string, usuarioId?: string): Promise<T> {
    const doc = await this.model
      .findByIdAndUpdate(id, { $set: this.desactivacion }, { new: true })
      .lean();
    if (!doc) throw new NotFoundException(`No existe el registro ${id} en ${this.tabla}`);
    await this.bitacora.registrar(usuarioId, 'desactivar', this.tabla, id);
    return doc as T;
  }
}

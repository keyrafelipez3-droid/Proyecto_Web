import { BadRequestException, NotFoundException } from '@nestjs/common';
import { FilterQuery, Model, PopulateOptions, Types } from 'mongoose';
import { BitacoraService, diferencias } from '../../bitacora/bitacora.service';
import { ListarGeoQueryDto, ListarQueryDto, Pagina } from '../dto/listar-query.dto';

export function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Referencia de un campo a otra colección (la "llave foránea" de MongoDB). Mongo no comprueba que
 * el id exista, así que el servicio lo hace antes de guardar: un registro nunca apunta a algo que
 * no existe (integridad referencial) ni se crea apuntando a algo desactivado.
 * El campo puede estar dentro de un arreglo: 'productos.productoId' o 'items.productoId'.
 */
export interface Referencia {
  campo: string;
  coleccion: string;
  etiqueta: string;
  /** false = basta con que exista (por ejemplo un archivo o un usuario histórico) */
  exigirActivo?: boolean;
}

const INACTIVOS = ['inactivo', 'inactiva'];

function valoresDe(obj: unknown, ruta: string[]): unknown[] {
  if (obj === undefined || obj === null) return [];
  if (Array.isArray(obj)) return obj.flatMap((o) => valoresDe(o, ruta));
  if (ruta.length === 0) return [obj];
  return valoresDe((obj as Record<string, unknown>)[ruta[0]], ruta.slice(1));
}

export abstract class BaseCrudService<T> {
  protected referencias: Referencia[] = [];
  protected abstract readonly tabla: string;
  protected camposBusqueda: string[] = ['nombre'];
  protected desactivacion: Record<string, unknown> = { activo: false };
  protected populate: PopulateOptions[] = [];
  protected filtrosPermitidos: string[] = [];

  protected constructor(
    protected readonly model: Model<T>,
    protected readonly bitacora: BitacoraService,
  ) {}

  protected construirFiltro(query: ListarGeoQueryDto & Record<string, unknown>): FilterQuery<T> {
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
    if (query.departamento && this.model.schema.path('geo.departamento')) {
      filtro['geo.departamento'] = query.departamento;
    }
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

  protected orden(query: ListarQueryDto): Record<string, 1 | -1> {
    const campo = query.orden && /^[a-zA-Z.]+$/.test(query.orden) && this.model.schema.path(query.orden) ? query.orden : 'createdAt';
    const dir = query.dir === 'asc' ? 1 : -1;
    return campo === 'createdAt' ? { createdAt: dir, _id: dir } : { [campo]: dir, createdAt: -1, _id: -1 };
  }

  listar(query: ListarGeoQueryDto & Record<string, unknown>): Promise<Pagina<T>> {
    return this.listarConFiltro(query, this.construirFiltro(query));
  }

  protected async listarConFiltro(query: ListarQueryDto, filtro: FilterQuery<T>): Promise<Pagina<T>> {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 20;
    const [data, total] = await Promise.all([
      this.model
        .find(filtro)
        .sort(this.orden(query))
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

  /**
   * Comprueba las referencias del dto. Al editar (actual) solo se exige que esté activo lo que
   * cambia: un registro viejo se puede seguir editando aunque su donante ya esté desactivado.
   */
  protected async validarReferencias(dto: object, actual?: Record<string, unknown> | null) {
    for (const ref of this.referencias) {
      const ruta = ref.campo.split('.');
      const ids = [...new Set(valoresDe(dto, ruta).filter((v) => v !== undefined && v !== null && v !== '').map(String))];
      if (ids.length === 0) continue;
      if (ids.some((id) => !Types.ObjectId.isValid(id))) {
        throw new BadRequestException(`${ref.etiqueta}: el id no es válido`);
      }
      const previos = new Set(actual ? valoresDe(actual, ruta).map(String) : []);
      const docs = await this.model.db
        .collection(ref.coleccion)
        .find({ _id: { $in: ids.map((id) => new Types.ObjectId(id)) } })
        .project({ activo: 1, estado: 1 })
        .toArray();
      if (docs.length !== ids.length) throw new BadRequestException(`${ref.etiqueta} no existe`);
      if (ref.exigirActivo !== false) {
        const inactivo = docs.find(
          (d) => !previos.has(String(d._id)) && (d.activo === false || INACTIVOS.includes(String(d.estado))),
        );
        if (inactivo) throw new BadRequestException(`${ref.etiqueta} está desactivado(a)`);
      }
    }
  }

  async crear(dto: Partial<T> | object, usuarioId?: string): Promise<T> {
    await this.validarReferencias(dto);
    const doc = await this.model.create(dto as any);
    await this.bitacora.registrar(usuarioId, 'crear', this.tabla, doc._id as Types.ObjectId);
    return doc.toObject() as T;
  }

  async editar(id: string, dto: Partial<T> | object, usuarioId?: string): Promise<T> {
    const antes = await this.model.findById(id).lean();
    if (this.referencias.length) {
      if (!antes) throw new NotFoundException(`No existe el registro ${id} en ${this.tabla}`);
      await this.validarReferencias(dto, antes as Record<string, unknown>);
    }
    const doc = await this.model
      .findByIdAndUpdate(id, { $set: dto }, { new: true, runValidators: true })
      .lean();
    if (!doc) throw new NotFoundException(`No existe el registro ${id} en ${this.tabla}`);
    await this.bitacora.registrar(usuarioId, 'editar', this.tabla, id, undefined, {
      cambios: diferencias(antes as Record<string, unknown>, dto as Record<string, unknown>),
    });
    return doc as T;
  }

  protected async impedirSi(coleccion: string, filtro: Record<string, unknown>, mensaje: string) {
    const n = await this.model.db.collection(coleccion).countDocuments(filtro);
    if (n > 0) throw new BadRequestException(mensaje.replace('{n}', String(n)));
  }

  async desactivar(id: string, usuarioId?: string): Promise<T> {
    const antes = await this.model.findById(id).lean();
    const doc = await this.model
      .findByIdAndUpdate(id, { $set: this.desactivacion }, { new: true })
      .lean();
    if (!doc) throw new NotFoundException(`No existe el registro ${id} en ${this.tabla}`);
    await this.bitacora.registrar(usuarioId, 'desactivar', this.tabla, id, undefined, {
      cambios: diferencias(antes as Record<string, unknown>, this.desactivacion),
    });
    return doc as T;
  }
}

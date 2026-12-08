import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Donante } from './schemas/donante.schema';
import { evitarDuplicado } from '../common/duplicados';

type Datos = { nombre?: string; nitCi?: string; tipo?: string; geo?: { departamento?: string } } & object;

@Injectable()
export class DonantesService extends BaseCrudService<Donante> implements OnModuleInit {
  private readonly logger = new Logger(DonantesService.name);
  protected readonly tabla = 'donantes';
  protected camposBusqueda = ['nombre', 'nitCi', 'contacto.nombre'];
  protected desactivacion = { activo: false };
  protected populate = [];
  protected filtrosPermitidos = [];
  protected referencias: Referencia[] = [{ campo: 'usuarioId', coleccion: 'usuarios', etiqueta: 'La cuenta vinculada' }];

  constructor(@InjectModel(Donante.name) model: Model<Donante>, bitacora: BitacoraService) {
    super(model, bitacora);
  }

  /**
   * Antes del índice único { usuarioId }, el portal podía crear dos donantes para la misma cuenta
   * (peticiones a la vez). Al arrancar se unen: se queda el más antiguo, las donaciones, aportes y
   * convenios de los otros pasan a él, y los otros quedan desactivados y sin cuenta (no se borran).
   * Después se crea el índice, que ya no puede fallar por esos duplicados.
   */
  async onModuleInit() {
    try {
      const grupos = await this.model.aggregate<{ _id: Types.ObjectId; ids: Types.ObjectId[] }>([
        { $match: { usuarioId: { $type: 'objectId' } } },
        { $sort: { createdAt: 1, _id: 1 } },
        { $group: { _id: '$usuarioId', ids: { $push: '$_id' }, n: { $sum: 1 } } },
        { $match: { n: { $gt: 1 } } },
      ]);
      for (const g of grupos) {
        const [queda, ...sobran] = g.ids;
        const db = this.model.db;
        for (const col of ['donaciones', 'aportes', 'convenios']) {
          await db.collection(col).updateMany({ donanteId: { $in: sobran } }, { $set: { donanteId: queda } });
        }
        await this.model.updateMany(
          { _id: { $in: sobran } },
          { $set: { activo: false, unidoCon: queda }, $unset: { usuarioId: '' } },
          { strict: false },
        );
        this.logger.warn(`Donante duplicado de la cuenta ${g._id}: ${sobran.length} ficha(s) unida(s) a ${queda}`);
      }
      await this.model.createIndexes();
    } catch (e) {
      this.logger.error(`No se pudieron unir donantes duplicados: ${(e as Error).message}`);
    }
  }

  private async sinDuplicar(dto: Datos, excluirId?: string) {
    const actual = excluirId ? await this.model.findById(excluirId).lean() : null;
    const tipo = dto.tipo ?? actual?.tipo;
    await evitarDuplicado(
      this.model,
      { nombre: dto.nombre, documento: dto.nitCi },
      // Dos personas pueden llamarse igual: el nombre solo cuenta entre empresas e instituciones
      { excluirId, filtro: { activo: true }, que: 'un donante', mismoNombre: (o) => tipo !== 'persona' && o.tipo === tipo },
    );
  }

  async crear(dto: Datos, usuarioId?: string): Promise<Donante> {
    await this.sinDuplicar(dto);
    return super.crear(dto, usuarioId);
  }

  async editar(id: string, dto: Datos, usuarioId?: string): Promise<Donante> {
    if (dto.nombre !== undefined || dto.nitCi !== undefined) await this.sinDuplicar(dto, id);
    return super.editar(id, dto, usuarioId);
  }
}

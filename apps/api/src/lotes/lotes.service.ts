import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, Model, Types } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { enTransaccion } from '../common/transaccion';
import { Lote } from './schemas/lote.schema';
import { CreateLoteDto } from './dto/create-lote.dto';
import { efectoEnDisponible, Movimiento } from '../movimientos/schemas/movimiento.schema';

@Injectable()
export class LotesService extends BaseCrudService<Lote> {
  protected readonly tabla = 'lotes';
  protected camposBusqueda = ['codigo'];
  protected desactivacion = { activo: false };
  protected populate = [
    { path: 'productoId', select: 'nombre unidad' },
    { path: 'ubicacionId', select: 'nombre tipo' },
  ];
  protected filtrosPermitidos = ['productoId', 'ubicacionId'];

  constructor(
    @InjectModel(Lote.name) model: Model<Lote>,
    @InjectModel(Movimiento.name) private readonly movimientos: Model<Movimiento>,
    bitacora: BitacoraService,
    @InjectConnection() private readonly connection: Connection,
  ) {
    super(model, bitacora);
  }

  /** Genera el siguiente código del día: L-20261126-001 */
  private async siguienteCodigo(session?: ClientSession): Promise<string> {
    const hoy = new Date();
    const fecha = `${hoy.getFullYear()}${String(hoy.getMonth() + 1).padStart(2, '0')}${String(hoy.getDate()).padStart(2, '0')}`;
    const prefijo = `L-${fecha}-`;
    const ultimo = await this.model
      .findOne({ codigo: { $regex: `^${prefijo}` } })
      .sort({ codigo: -1 })
      .session(session ?? null)
      .lean();
    const n = ultimo ? Number(ultimo.codigo.slice(prefijo.length)) + 1 : 1;
    return `${prefijo}${String(n).padStart(3, '0')}`;
  }

  /**
   * Reglas de inocuidad alimentaria al guardar un lote:
   * - no entra al inventario un producto ya vencido (se registra como rechazo);
   * - un producto de una categoría que requiere frío no puede guardarse en una ubicación a temperatura ambiente.
   */
  async validarAlmacenamiento(productoId: string, ubicacionId: string, vencimiento?: string | Date, session?: ClientSession) {
    if (vencimiento) {
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);
      if (new Date(vencimiento) < hoy) {
        throw new BadRequestException('Ese producto ya está vencido: regístralo como rechazado, no como lote');
      }
    }
    const [producto] = await this.connection
      .collection('productos')
      .aggregate(
        [
          { $match: { _id: new Types.ObjectId(productoId) } },
          { $lookup: { from: 'categorias', localField: 'categoriaId', foreignField: '_id', as: 'c' } },
          { $project: { nombre: 1, requiereFrio: { $arrayElemAt: ['$c.requiereFrio', 0] } } },
        ],
        { session },
      )
      .toArray();
    if (!producto) throw new BadRequestException('El producto no existe');
    const ubicacion = await this.connection
      .collection('ubicaciones')
      .findOne({ _id: new Types.ObjectId(ubicacionId) }, { session });
    if (!ubicacion || ubicacion.activo === false) throw new BadRequestException('La ubicación no existe o está inactiva');
    if (producto.requiereFrio && (ubicacion.conservacion ?? 'ambiente') === 'ambiente') {
      throw new BadRequestException(
        `${producto.nombre} requiere cadena de frío: guárdalo en una ubicación refrigerada o congelada (no en "${ubicacion.nombre}")`,
      );
    }
  }

  /**
   * Crea el lote y, en la misma transacción, su movimiento de entrada.
   * Si se pasa una sesión (por ejemplo desde la recepción de una donación), usa esa.
   */
  async crear(dto: CreateLoteDto, usuarioId?: string, session?: ClientSession): Promise<Lote> {
    const trabajo = async (s: ClientSession | undefined) => {
      await this.validarAlmacenamiento(dto.productoId, dto.ubicacionId, dto.vencimiento, s);
      const [lote] = await this.model.create(
        [
          {
            ...dto,
            origen: { tipo: dto.origen.tipo, id: new Types.ObjectId(dto.origen.id) },
            disponible: dto.cantidad,
            codigo: await this.siguienteCodigo(s),
          },
        ],
        { session: s },
      );
      await this.movimientos.create(
        [
          {
            loteId: lote._id,
            tipo: 'entrada',
            cantidad: dto.cantidad,
            responsableId: usuarioId ? new Types.ObjectId(usuarioId) : undefined,
            motivo: `Ingreso por ${dto.origen.tipo}`,
            fecha: new Date(),
          },
        ],
        { session: s },
      );
      await this.bitacora.registrar(usuarioId, 'crear', this.tabla, lote._id, s);
      return lote.toObject();
    };
    return session ? trabajo(session) : enTransaccion(this.connection, trabajo);
  }

  /** Control de calidad: disponible debe ser igual a la suma de sus movimientos. */
  async verificar(id: string) {
    const lote = (await this.buscarPorId(id)) as Lote & { _id: Types.ObjectId };
    const movs = await this.movimientos.find({ loteId: lote._id }).sort({ fecha: 1 }).lean();
    const suma = movs.reduce((s, m) => s + efectoEnDisponible(m.tipo, m.cantidad), 0);
    const redondo = (n: number) => Math.round(n * 1000) / 1000;
    return {
      loteId: lote._id,
      codigo: lote.codigo,
      disponible: lote.disponible,
      sumaMovimientos: redondo(suma),
      cuadra: redondo(suma) === redondo(lote.disponible),
      movimientos: movs,
    };
  }

  /** Stock disponible por producto (suma de lotes activos). */
  stock() {
    return this.model.aggregate([
      { $match: { activo: true, disponible: { $gt: 0 } } },
      {
        $group: {
          _id: '$productoId',
          disponible: { $sum: '$disponible' },
          lotes: { $sum: 1 },
          proximoVencimiento: { $min: '$vencimiento' },
        },
      },
      { $lookup: { from: 'productos', localField: '_id', foreignField: '_id', as: 'producto' } },
      { $unwind: '$producto' },
      {
        $project: {
          _id: 0,
          productoId: '$_id',
          nombre: '$producto.nombre',
          unidad: '$producto.unidad',
          disponible: 1,
          lotes: 1,
          proximoVencimiento: 1,
        },
      },
      { $sort: { nombre: 1 } },
    ]);
  }

  /** Lotes con vencimiento en los próximos N días (primero en vencer, primero en salir). */
  porVencer(dias: number) {
    const limite = new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
    return this.model
      .find({ activo: true, disponible: { $gt: 0 }, vencimiento: { $lte: limite } })
      .sort({ vencimiento: 1 })
      .populate(this.populate)
      .lean();
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, Model, Types } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { enTransaccion } from '../common/transaccion';
import { Lote } from './schemas/lote.schema';
import { CreateLoteDto } from './dto/create-lote.dto';
import { efectoEnDisponible, Movimiento } from '../movimientos/schemas/movimiento.schema';
import { hoyCompacto, inicioDeHoy } from '../common/fechas';
import { fueraDeRango } from '../common/frio';

export interface DatosRecepcion {
  tipoFecha?: string;
  temperaturaRecepcion?: number;
}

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

  private async siguienteCodigo(session?: ClientSession): Promise<string> {
    const prefijo = `L-${hoyCompacto()}-`;
    const ultimo = await this.model
      .findOne({ codigo: { $regex: `^${prefijo}` } })
      .sort({ codigo: -1 })
      .session(session ?? null)
      .lean();
    const n = ultimo ? Number(ultimo.codigo.slice(prefijo.length)) + 1 : 1;
    return `${prefijo}${String(n).padStart(3, '0')}`;
  }

  /**
   * Reglas de inocuidad al guardar un lote en una ubicación. `recepcion` se pasa cuando el lote entra al
   * inventario (donación, compra o POST /lotes): ahí se exige la temperatura si va a frío. En un traslado no.
   */
  async validarAlmacenamiento(
    productoId: string,
    ubicacionId: string,
    vencimiento?: string | Date,
    session?: ClientSession,
    recepcion?: DatosRecepcion,
  ) {
    if (vencimiento && (recepcion?.tipoFecha ?? 'vencimiento') === 'vencimiento') {
      if (new Date(vencimiento) < inicioDeHoy()) {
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
    if (recepcion && (ubicacion.conservacion ?? 'ambiente') !== 'ambiente') {
      const t = recepcion.temperaturaRecepcion;
      if (t === undefined || t === null || Number.isNaN(Number(t))) {
        throw new BadRequestException(`${producto.nombre} va a "${ubicacion.nombre}" (${ubicacion.conservacion}): mide e indica la temperatura al recibir`);
      }
      const motivo = fueraDeRango(ubicacion.conservacion, Number(t));
      if (motivo) {
        throw new BadRequestException(`${producto.nombre}: ${motivo}. Se rompió la cadena de frío: regístralo como rechazado`);
      }
    }
  }

  async crear(dto: CreateLoteDto, usuarioId?: string, session?: ClientSession, recepcionCompraValidada = false): Promise<Lote> {
    const trabajo = async (s: ClientSession | undefined) => {
      await this.validarAlmacenamiento(dto.productoId, dto.ubicacionId, dto.vencimiento, s, {
        tipoFecha: dto.tipoFecha,
        temperaturaRecepcion: dto.temperaturaRecepcion,
      });
      const [lote] = await this.model.create(
        [
          {
            ...dto,
            loteFabricante: dto.loteFabricante?.trim() || undefined,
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
            motivo: dto.origen.tipo === 'donacion' ? 'Ingreso por donación' : 'Ingreso por compra',
            fecha: new Date(),
          },
        ],
        { session: s },
      );
      await this.bitacora.registrar(usuarioId, 'crear', this.tabla, lote._id, s);
      return lote.toObject();
    };
    if (dto.origen.tipo === 'compra' && !recepcionCompraValidada) {
      throw new BadRequestException('Los lotes comprados se registran al recibir la compra desde Compras, no manualmente desde Lotes');
    }
    if (session) return trabajo(session);
    // En instalaciones de desarrollo sin replica set, la recepción puede operar sin sesión.
    // Solo el servicio de Compras puede indicar que ya validó cada cantidad y el origen.
    if (!recepcionCompraValidada) await this.validarOrigen(dto.origen.tipo, dto.origen.id);
    return enTransaccion(this.connection, trabajo);
  }

  private async validarOrigen(tipo: string, id: string) {
    const col = tipo === 'donacion' ? 'donaciones' : 'compras';
    const origen = await this.connection.collection(col).findOne({ _id: new Types.ObjectId(id) });
    if (!origen || origen.activo === false) {
      throw new BadRequestException(`La ${tipo === 'donacion' ? 'donación' : 'compra'} de origen no existe o está desactivada`);
    }
    if (tipo === 'donacion' && origen.estado !== 'recibida') {
      throw new BadRequestException('La donación todavía no fue recibida: registra sus lotes con el botón Recibir');
    }
  }

  async editar(id: string, dto: { vencimiento?: string; tipoFecha?: string; loteFabricante?: string }, usuarioId?: string): Promise<Lote> {
    if (dto.vencimiento && (dto.tipoFecha ?? 'vencimiento') === 'vencimiento') {
      // Inocuidad (Ley 830): un lote vencido no se "revive" cambiando la fecha; se da de baja con una merma.
      if (new Date(dto.vencimiento) < inicioDeHoy()) {
        throw new BadRequestException('La nueva fecha de vencimiento no puede ser pasada');
      }
      const actual = await this.model.findById(id).lean();
      if (actual?.vencimiento && actual.vencimiento < inicioDeHoy() && (actual.tipoFecha ?? 'vencimiento') === 'vencimiento') {
        throw new BadRequestException('El lote ya está vencido: regístralo como merma, no cambies la fecha');
      }
    }
    return super.editar(id, dto, usuarioId);
  }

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

  async buscarPorCodigo(codigo: string) {
    const limpio = codigo.trim().toUpperCase().replace(/^BAB-LOTE:/, '');
    const lote = await this.model.findOne({ codigo: limpio }).populate(this.populate).lean();
    if (!lote) throw new NotFoundException(`No existe el lote ${limpio}`);
    return lote;
  }

  stock() {
    return this.model.aggregate([
      { $match: { activo: true, disponible: { $gt: 0 } } },
      {
        $group: {
          _id: '$productoId',
          disponible: { $sum: { $cond: [{ $eq: ['$retenido', true] }, 0, '$disponible'] } },
          retenido: { $sum: { $cond: [{ $eq: ['$retenido', true] }, '$disponible', 0] } },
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
          retenido: 1,
          lotes: 1,
          proximoVencimiento: 1,
        },
      },
      { $sort: { nombre: 1 } },
    ]);
  }

  porVencer(dias: number) {
    const limite = new Date(inicioDeHoy().getTime() + dias * 24 * 60 * 60 * 1000);
    return this.model
      .find({ activo: true, disponible: { $gt: 0 }, vencimiento: { $lte: limite } })
      .sort({ vencimiento: 1 })
      .populate(this.populate)
      .lean();
  }

  async historia(id: string) {
    const lote = (await this.buscarPorId(id)) as Lote & { _id: Types.ObjectId; createdAt?: Date };
    const db = this.connection;
    let origen: Record<string, unknown> | null = null;
    if (lote.origen?.tipo === 'donacion') {
      const [d] = await db
        .collection('donaciones')
        .aggregate([
          { $match: { _id: lote.origen.id } },
          { $lookup: { from: 'donantes', localField: 'donanteId', foreignField: '_id', as: 'donante' } },
          { $lookup: { from: 'usuarios', localField: 'voluntarioId', foreignField: '_id', as: 'voluntario' } },
          {
            $project: {
              fecha: 1,
              punto: 1,
              pesoKg: 1,
              estado: 1,
              donante: { $arrayElemAt: ['$donante.nombre', 0] },
              tipoDonante: { $arrayElemAt: ['$donante.tipo', 0] },
              recibio: { $arrayElemAt: ['$voluntario.nombre', 0] },
            },
          },
        ])
        .toArray();
      origen = d ? { tipo: 'donacion', ...d } : null;
    } else if (lote.origen?.tipo === 'compra') {
      const [c] = await db
        .collection('compras')
        .aggregate([
          { $match: { _id: lote.origen.id } },
          { $lookup: { from: 'proveedores', localField: 'proveedorId', foreignField: '_id', as: 'proveedor' } },
          { $project: { fecha: 1, total: 1, proveedor: { $arrayElemAt: ['$proveedor.nombre', 0] } } },
        ])
        .toArray();
      origen = c ? { tipo: 'compra', ...c } : null;
    }
    const movimientos = await this.movimientos
      .find({ loteId: lote._id })
      .sort({ fecha: 1 })
      .populate([
        { path: 'responsableId', select: 'nombre' },
        { path: 'ubicacionOrigenId', select: 'nombre' },
        { path: 'ubicacionDestinoId', select: 'nombre' },
      ])
      .lean();
    const entregas = await db
      .collection('entregas')
      .aggregate([
        { $match: { activo: true, 'items.loteId': lote._id } },
        { $lookup: { from: 'solicitudes', localField: 'solicitudId', foreignField: '_id', as: 's' } },
        { $lookup: { from: 'organizaciones', localField: 's.organizacionId', foreignField: '_id', as: 'o' } },
        { $lookup: { from: 'emergencias', localField: 's.emergenciaId', foreignField: '_id', as: 'e' } },
        {
          $project: {
            codigo: 1,
            fecha: 1,
            personas: 1,
            organizacion: { $arrayElemAt: ['$o.nombre', 0] },
            emergencia: { $concat: [{ $ifNull: [{ $arrayElemAt: ['$e.tipo', 0] }, ''] }, ' · ', { $ifNull: [{ $arrayElemAt: ['$e.zona', 0] }, ''] }] },
            cantidad: {
              $sum: {
                $map: {
                  input: { $filter: { input: '$items', cond: { $eq: ['$$this.loteId', lote._id] } } },
                  in: '$$this.cantidad',
                },
              },
            },
          },
        },
        { $sort: { fecha: 1 } },
      ])
      .toArray();
    const verificacion = await this.verificar(id);
    return {
      lote,
      origen,
      movimientos,
      entregas: entregas.map((e) => ({ ...e, beneficiario: e.organizacion ?? `Emergencia: ${e.emergencia}` })),
      cuadra: verificacion.cuadra,
      sumaMovimientos: verificacion.sumaMovimientos,
    };
  }

  async desactivar(id: string, usuarioId?: string): Promise<Lote> {
    await this.impedirSi(
      'lotes',
      { _id: new Types.ObjectId(id), disponible: { $gt: 0 } },
      'El lote todavía tiene stock: registra una merma, un ajuste o una entrega antes de desactivarlo',
    );
    return super.desactivar(id, usuarioId);
  }
}

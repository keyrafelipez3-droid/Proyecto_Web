import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { Lote } from '../lotes/schemas/lote.schema';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { AportesService } from '../aportes/aportes.service';
import { LotesService } from '../lotes/lotes.service';
import { enTransaccion } from '../common/transaccion';
import { Compra } from './schemas/compra.schema';
import { CreateCompraDto, ItemCompraDto } from './dto/create-compra.dto';
import { UpdateCompraDto } from './dto/update-compra.dto';
import { RecibirCompraDto } from './dto/recibir-compra.dto';

const redondear = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class ComprasService extends BaseCrudService<Compra> {
  protected readonly tabla = 'compras';
  protected camposBusqueda = [];
  protected desactivacion = { activo: false };
  protected populate = [
    { path: 'proveedorId', select: 'nombre' },
    { path: 'items.productoId', select: 'nombre unidad' },
    { path: 'facturaId', select: 'url formato' },
  ];
  protected filtrosPermitidos = ['proveedorId'];
  protected referencias: Referencia[] = [
    { campo: 'proveedorId', coleccion: 'proveedores', etiqueta: 'El proveedor' },
    { campo: 'items.productoId', coleccion: 'productos', etiqueta: 'Un producto de la compra' },
    { campo: 'facturaId', coleccion: 'archivos', etiqueta: 'La factura', exigirActivo: false },
  ];

  constructor(
    @InjectModel(Compra.name) model: Model<Compra>,
    bitacora: BitacoraService,
    private readonly aportes: AportesService,
    private readonly lotes: LotesService,
    @InjectModel(Lote.name) private readonly lotesModel: Model<Lote>,
    @InjectConnection() private readonly connection: Connection,
  ) {
    super(model, bitacora);
  }

  lotesDeCompra(id: string) {
    return this.lotesModel
      .find({ 'origen.tipo': 'compra', 'origen.id': new Types.ObjectId(id) })
      .populate('productoId', 'nombre unidad')
      .populate('ubicacionId', 'nombre')
      .lean();
  }

  private calcular(items: ItemCompraDto[]) {
    const conSubtotal = items.map((i) => ({ ...i, subtotal: redondear(i.cantidad * i.precioUnitario) }));
    const total = redondear(conSubtotal.reduce((s, i) => s + i.subtotal, 0));
    return { items: conSubtotal, total };
  }

  async crear(dto: CreateCompraDto, usuarioId?: string): Promise<Compra> {
    const { items, total } = this.calcular(dto.items);
    const { saldo } = await this.aportes.saldo();
    if (total > saldo) {
      throw new BadRequestException(
        `El saldo no alcanza para esta compra (total Bs ${total.toFixed(2)}, saldo Bs ${saldo.toFixed(2)})`,
      );
    }
    // El estado 'recibida' se asigna exclusivamente cuando se crean todos los lotes de la compra.
    return super.crear({ ...dto, items, total, estado: 'registrada' }, usuarioId);
  }

  /** Si la compra ya generó lotes, cambiar sus productos o anularla rompe la trazabilidad lote → compra. */
  private impedirSiTieneLotes(id: string, accion: string) {
    return this.impedirSi(
      'lotes',
      { 'origen.tipo': 'compra', 'origen.id': new Types.ObjectId(id) },
      `Esta compra ya generó {n} lote(s) en el inventario: no se puede ${accion}. Corrige los lotes con un ajuste`,
    );
  }

  async editar(id: string, dto: UpdateCompraDto, usuarioId?: string): Promise<Compra> {
    const actual = await this.model.findById(id).lean();
    if (!actual) throw new NotFoundException(`No existe la compra ${id}`);
    if (actual.estado === 'recibida' || !actual.activo) {
      throw new BadRequestException('La compra ya fue recibida o anulada y no se puede editar');
    }
    const cambios: Record<string, unknown> = { ...dto };
    if (dto.items) {
      await this.impedirSiTieneLotes(id, 'cambiar sus productos');
      const { items, total } = this.calcular(dto.items);
      const { saldo } = await this.aportes.saldo();
      if (total - actual.total > saldo) {
        throw new BadRequestException('El saldo no alcanza para esta compra');
      }
      cambios.items = items;
      cambios.total = total;
    }
    return super.editar(id, cambios, usuarioId);
  }

  async desactivar(id: string, usuarioId?: string): Promise<Compra> {
    const actual = await this.model.findById(id).lean();
    if (!actual) throw new NotFoundException(`No existe la compra ${id}`);
    if (actual.estado === 'recibida') {
      throw new BadRequestException('La compra ya generó lotes y no se puede anular. Corrige existencias con ajustes de inventario');
    }
    await this.impedirSiTieneLotes(id, 'desactivar');
    return super.desactivar(id, usuarioId);
  }

  async recibir(id: string, dto: RecibirCompraDto, usuarioId: string) {
    return enTransaccion(this.connection, async (session) => {
      const compra = await this.model.findById(id).session(session ?? null);
      if (!compra || compra.activo === false) throw new NotFoundException(`La compra ${id} no existe o fue anulada`);
      if (compra.estado !== 'registrada') throw new BadRequestException('Esta compra ya se recibió: no se puede ingresar dos veces al inventario');

      const cantidades = new Map<string, number>();
      for (const item of compra.items) {
        const clave = String(item.productoId);
        cantidades.set(clave, (cantidades.get(clave) ?? 0) + item.cantidad);
      }
      const recibidos = new Map<string, number>();
      for (const item of dto.items) {
        if (!cantidades.has(item.productoId)) throw new BadRequestException('La recepción contiene un producto que no figura en la compra');
        recibidos.set(item.productoId, (recibidos.get(item.productoId) ?? 0) + item.cantidad);
      }
      for (const [productoId, cantidadComprada] of cantidades) {
        if (Math.abs(cantidadComprada - (recibidos.get(productoId) ?? 0)) > 0.0001) {
          throw new BadRequestException('La cantidad recibida de cada producto debe igualar la cantidad comprada; puedes repartirla en varios lotes');
        }
      }

      // Validar ubicaciones, cadena de frío y vencimientos ANTES de escribir cualquier lote.
      // En desarrollo puede no haber transacciones; así evitamos recepciones parciales por errores de datos.
      for (const item of dto.items) {
        await this.lotes.validarAlmacenamiento(item.productoId, item.ubicacionId, item.vencimiento, session, {
          tipoFecha: item.tipoFecha,
          temperaturaRecepcion: item.temperaturaRecepcion,
        });
      }
      const lotes: Awaited<ReturnType<LotesService['crear']>>[] = [];
      for (const item of dto.items) {
        lotes.push(await this.lotes.crear({
          origen: { tipo: 'compra', id },
          productoId: item.productoId,
          cantidad: item.cantidad,
          ubicacionId: item.ubicacionId,
          vencimiento: item.vencimiento,
          tipoFecha: item.tipoFecha,
          loteFabricante: item.loteFabricante,
          temperaturaRecepcion: item.temperaturaRecepcion,
        }, usuarioId, session, true));
      }
      compra.estado = 'recibida';
      compra.fechaRecepcion = new Date();
      compra.recibidoPor = new Types.ObjectId(usuarioId);
      compra.observacionesRecepcion = dto.observaciones?.trim() || undefined;
      await compra.save({ session });
      await this.bitacora.registrar(usuarioId, 'recibir', this.tabla, new Types.ObjectId(id), session, {
        detalle: `${lotes.length} lote(s) creados en el inventario`,
      });
      return { compra: compra.toObject(), lotes };
    });
  }
}

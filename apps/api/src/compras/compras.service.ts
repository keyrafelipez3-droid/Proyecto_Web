import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { AportesService } from '../aportes/aportes.service';
import { Compra } from './schemas/compra.schema';
import { CreateCompraDto, ItemCompraDto } from './dto/create-compra.dto';
import { UpdateCompraDto } from './dto/update-compra.dto';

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
  ) {
    super(model, bitacora);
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
    return super.crear({ ...dto, items, total }, usuarioId);
  }

  /** Si la compra ya generó lotes, cambiar sus productos o anularla rompe la trazabilidad lote → compra. */
  private impedirSiTieneLotes(id: string, accion: string) {
    return this.impedirSi(
      'lotes',
      { 'origen.tipo': 'compra', 'origen.id': new Types.ObjectId(id) },
      `Esta compra ya generó {n} lote(s) en el inventario: no se puede ${accion}. Corrige los lotes con un ajuste`,
    );
  }

  async desactivar(id: string, usuarioId?: string): Promise<Compra> {
    await this.impedirSiTieneLotes(id, 'desactivar');
    return super.desactivar(id, usuarioId);
  }

  async editar(id: string, dto: UpdateCompraDto, usuarioId?: string): Promise<Compra> {
    const cambios: Record<string, unknown> = { ...dto };
    if (dto.items) {
      await this.impedirSiTieneLotes(id, 'cambiar sus productos');
      const actual = await this.model.findById(id).lean();
      if (!actual) throw new NotFoundException(`No existe la compra ${id}`);
      const { items, total } = this.calcular(dto.items);
      const { saldo } = await this.aportes.saldo();
      if (actual.activo && total - actual.total > saldo) {
        throw new BadRequestException('El saldo no alcanza para esta compra');
      }
      cambios.items = items;
      cambios.total = total;
    }
    return super.editar(id, cambios, usuarioId);
  }
}

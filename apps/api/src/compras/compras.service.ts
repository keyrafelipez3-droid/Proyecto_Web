import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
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

  /** Calcula subtotales y total, y rechaza la compra si el saldo no alcanza. */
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

  async editar(id: string, dto: UpdateCompraDto, usuarioId?: string): Promise<Compra> {
    const cambios: Record<string, unknown> = { ...dto };
    if (dto.items) {
      const actual = await this.model.findById(id).lean();
      if (!actual) throw new NotFoundException(`No existe la compra ${id}`);
      const { items, total } = this.calcular(dto.items);
      const { saldo } = await this.aportes.saldo();
      // El total actual ya está descontado del saldo: se compara solo la diferencia.
      if (actual.activo && total - actual.total > saldo) {
        throw new BadRequestException('El saldo no alcanza para esta compra');
      }
      cambios.items = items;
      cambios.total = total;
    }
    return super.editar(id, cambios, usuarioId);
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, Model } from 'mongoose';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Aporte } from './schemas/aporte.schema';
import { UpdateAporteDto } from './dto/update-aporte.dto';

@Injectable()
export class AportesService extends BaseCrudService<Aporte> {
  protected readonly tabla = 'aportes';
  protected camposBusqueda = ['formaPago'];
  protected desactivacion = { activo: false };
  protected populate = [
    { path: 'donanteId', select: 'nombre tipo' },
    { path: 'comprobanteId', select: 'url formato' },
  ];
  protected filtrosPermitidos = ['donanteId', 'formaPago'];
  protected referencias: Referencia[] = [
    { campo: 'donanteId', coleccion: 'donantes', etiqueta: 'El donante' },
    { campo: 'comprobanteId', coleccion: 'archivos', etiqueta: 'El comprobante', exigirActivo: false },
  ];

  constructor(
    @InjectModel(Aporte.name) model: Model<Aporte>,
    bitacora: BitacoraService,
    @InjectConnection() private readonly connection: Connection,
  ) {
    super(model, bitacora);
  }

  private async comprobarSaldo(id: string, montoNuevo: number) {
    const actual = await this.model.findById(id).lean();
    if (!actual) throw new NotFoundException(`No existe el aporte ${id}`);
    if (!actual.activo) return;
    const { saldo } = await this.saldo();
    const resultante = Math.round((saldo - actual.monto + montoNuevo) * 100) / 100;
    if (resultante < 0) {
      throw new BadRequestException(
        `No se puede: el saldo quedaría en Bs ${resultante.toFixed(2)} porque ese dinero ya se usó en compras`,
      );
    }
  }

  async editar(id: string, dto: UpdateAporteDto, usuarioId?: string): Promise<Aporte> {
    if (dto.monto !== undefined) await this.comprobarSaldo(id, dto.monto);
    return super.editar(id, dto, usuarioId);
  }

  async desactivar(id: string, usuarioId?: string): Promise<Aporte> {
    await this.comprobarSaldo(id, 0);
    return super.desactivar(id, usuarioId);
  }

  async saldo(session?: ClientSession) {
    const sumar = async (coleccion: string, campo: string) => {
      const [r] = await this.connection
        .collection(coleccion)
        .aggregate([{ $match: { activo: true } }, { $group: { _id: null, total: { $sum: `$${campo}` } } }], {
          session,
        })
        .toArray();
      return Number(r?.total ?? 0);
    };
    const totalAportes = await sumar('aportes', 'monto');
    const totalCompras = await sumar('compras', 'total');
    const redondear = (n: number) => Math.round(n * 100) / 100;
    return {
      saldo: redondear(totalAportes - totalCompras),
      totalAportes: redondear(totalAportes),
      totalCompras: redondear(totalCompras),
    };
  }
}

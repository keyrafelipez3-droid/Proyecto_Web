import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, Model } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Aporte } from './schemas/aporte.schema';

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

  constructor(
    @InjectModel(Aporte.name) model: Model<Aporte>,
    bitacora: BitacoraService,
    @InjectConnection() private readonly connection: Connection,
  ) {
    super(model, bitacora);
  }

  /**
   * Saldo disponible = suma de aportes activos − suma de compras activas (en Bs).
   * Se lee la colección compras directamente para no importar el schema de otro módulo.
   */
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

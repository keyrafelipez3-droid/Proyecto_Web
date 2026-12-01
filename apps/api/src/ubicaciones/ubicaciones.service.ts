import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Ubicacion } from './schemas/ubicacion.schema';

@Injectable()
export class UbicacionesService extends BaseCrudService<Ubicacion> {
  protected readonly tabla = 'ubicaciones';
  protected camposBusqueda = ['nombre', 'zona', 'campana.nombre'];
  protected desactivacion = { activo: false };
  protected populate = [];
  protected filtrosPermitidos = ['conservacion'];

  constructor(@InjectModel(Ubicacion.name) model: Model<Ubicacion>, bitacora: BitacoraService) {
    super(model, bitacora);
  }

  async desactivar(id: string, usuarioId?: string): Promise<Ubicacion> {
    await this.impedirSi(
      'lotes',
      { ubicacionId: new Types.ObjectId(id), activo: true, disponible: { $gt: 0 } },
      'En esta ubicación hay {n} lote(s) con stock: trasládalos antes de desactivarla',
    );
    return super.desactivar(id, usuarioId);
  }
}

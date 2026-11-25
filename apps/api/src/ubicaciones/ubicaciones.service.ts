import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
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
}

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Emergencia } from './schemas/emergencia.schema';

@Injectable()
export class EmergenciasService extends BaseCrudService<Emergencia> {
  protected readonly tabla = 'emergencias';
  protected camposBusqueda = ['zona', 'autoridad.nombre'];
  protected desactivacion = { estado: 'cerrada' };
  protected populate = [];
  protected filtrosPermitidos = ['zona'];

  constructor(@InjectModel(Emergencia.name) model: Model<Emergencia>, bitacora: BitacoraService) {
    super(model, bitacora);
  }
}

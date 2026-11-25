import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Donante } from './schemas/donante.schema';

@Injectable()
export class DonantesService extends BaseCrudService<Donante> {
  protected readonly tabla = 'donantes';
  protected camposBusqueda = ['nombre', 'nitCi', 'contacto.nombre'];
  protected desactivacion = { activo: false };
  protected populate = [];
  protected filtrosPermitidos = [];

  constructor(@InjectModel(Donante.name) model: Model<Donante>, bitacora: BitacoraService) {
    super(model, bitacora);
  }
}

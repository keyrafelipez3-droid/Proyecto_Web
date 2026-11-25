import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Organizacion } from './schemas/organizacion.schema';

@Injectable()
export class OrganizacionesService extends BaseCrudService<Organizacion> {
  protected readonly tabla = 'organizaciones';
  protected camposBusqueda = ['nombre', 'zona', 'responsable.nombre'];
  protected desactivacion = { estado: 'inactiva' };
  protected populate = [];
  protected filtrosPermitidos = ['zona'];

  constructor(@InjectModel(Organizacion.name) model: Model<Organizacion>, bitacora: BitacoraService) {
    super(model, bitacora);
  }
}

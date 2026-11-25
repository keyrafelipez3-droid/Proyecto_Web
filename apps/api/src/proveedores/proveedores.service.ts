import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Proveedor } from './schemas/proveedor.schema';

@Injectable()
export class ProveedoresService extends BaseCrudService<Proveedor> {
  protected readonly tabla = 'proveedores';
  protected camposBusqueda = ['nombre', 'nit', 'contacto.nombre'];
  protected desactivacion = { activo: false };
  protected populate = [];
  protected filtrosPermitidos = [];

  constructor(@InjectModel(Proveedor.name) model: Model<Proveedor>, bitacora: BitacoraService) {
    super(model, bitacora);
  }
}

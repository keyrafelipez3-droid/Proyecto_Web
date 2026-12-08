import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Proveedor } from './schemas/proveedor.schema';

@Injectable()
export class ProveedoresService extends BaseCrudService<Proveedor> {
  protected readonly tabla = 'proveedores';
  protected camposBusqueda = ['nombre', 'nit', 'contacto.nombre'];
  protected desactivacion = { activo: false };
  protected populate = [];
  protected filtrosPermitidos = [];
  protected referencias: Referencia[] = [{ campo: 'productos', coleccion: 'productos', etiqueta: 'Un producto del proveedor' }];

  constructor(@InjectModel(Proveedor.name) model: Model<Proveedor>, bitacora: BitacoraService) {
    super(model, bitacora);
  }
}

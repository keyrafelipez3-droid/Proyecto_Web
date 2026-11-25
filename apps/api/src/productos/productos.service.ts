import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Producto } from './schemas/producto.schema';

@Injectable()
export class ProductosService extends BaseCrudService<Producto> {
  protected readonly tabla = 'productos';
  protected camposBusqueda = ['nombre'];
  protected desactivacion = { activo: false };
  protected populate = [{ path: 'categoriaId', select: 'nombre requiereFrio' }];
  protected filtrosPermitidos = ['categoriaId', 'unidad'];

  constructor(@InjectModel(Producto.name) model: Model<Producto>, bitacora: BitacoraService) {
    super(model, bitacora);
  }
}

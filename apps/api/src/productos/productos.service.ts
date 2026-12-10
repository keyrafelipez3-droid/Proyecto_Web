import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Producto } from './schemas/producto.schema';

@Injectable()
export class ProductosService extends BaseCrudService<Producto> {
  protected readonly tabla = 'productos';
  protected camposBusqueda = ['nombre'];
  protected desactivacion = { activo: false };
  protected populate = [{ path: 'categoriaId', select: 'nombre requiereFrio' }];
  protected filtrosPermitidos = ['categoriaId', 'unidad'];
  protected referencias: Referencia[] = [{ campo: 'categoriaId', coleccion: 'categorias', etiqueta: 'La categoría' }];

  constructor(@InjectModel(Producto.name) model: Model<Producto>, bitacora: BitacoraService) {
    super(model, bitacora);
  }

  async desactivar(id: string, usuarioId?: string): Promise<Producto> {
    await this.impedirSi(
      'lotes',
      { productoId: new Types.ObjectId(id), activo: true, disponible: { $gt: 0 } },
      'Este producto tiene {n} lote(s) con stock: entrégalos o regístralos como merma antes de desactivarlo',
    );
    return super.desactivar(id, usuarioId);
  }
}

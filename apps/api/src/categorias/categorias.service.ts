import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Categoria } from './schemas/categoria.schema';

@Injectable()
export class CategoriasService extends BaseCrudService<Categoria> {
  protected readonly tabla = 'categorias';
  protected camposBusqueda = ['nombre'];
  protected desactivacion = { activo: false };
  protected populate = [];
  protected filtrosPermitidos = [];

  constructor(@InjectModel(Categoria.name) model: Model<Categoria>, bitacora: BitacoraService) {
    super(model, bitacora);
  }

  async desactivar(id: string, usuarioId?: string): Promise<Categoria> {
    await this.impedirSi(
      'productos',
      { categoriaId: new Types.ObjectId(id), activo: true },
      'Esta categoría tiene {n} producto(s) activo(s): cámbialos de categoría o desactívalos primero',
    );
    return super.desactivar(id, usuarioId);
  }
}

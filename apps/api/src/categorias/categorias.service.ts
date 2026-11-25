import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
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
}

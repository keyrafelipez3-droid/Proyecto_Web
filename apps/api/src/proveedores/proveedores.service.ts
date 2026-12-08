import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Proveedor } from './schemas/proveedor.schema';
import { evitarDuplicado } from '../common/duplicados';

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

  async crear(dto: { nombre?: string; nit?: string } & object, usuarioId?: string): Promise<Proveedor> {
    await evitarDuplicado(this.model, { nombre: dto.nombre, documento: dto.nit, campoDocumento: 'nit' }, { filtro: { activo: true }, que: 'un proveedor' });
    return super.crear(dto, usuarioId);
  }

  async editar(id: string, dto: { nombre?: string; nit?: string } & object, usuarioId?: string): Promise<Proveedor> {
    if (dto.nombre !== undefined || dto.nit !== undefined) {
      await evitarDuplicado(this.model, { nombre: dto.nombre, documento: dto.nit, campoDocumento: 'nit' }, { excluirId: id, filtro: { activo: true }, que: 'un proveedor' });
    }
    return super.editar(id, dto, usuarioId);
  }
}

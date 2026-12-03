import { BadRequestException, Injectable } from '@nestjs/common';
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

  private validarFecha(fecha?: string | Date) {
    if (fecha === undefined) return;
    const limite = new Date(Date.now() - 4 * 3600000 + 2 * 86400000).toISOString().slice(0, 10);
    if (new Date(fecha).toISOString().slice(0, 10) > limite) {
      throw new BadRequestException('La fecha de la emergencia puede ser hasta 2 días después de hoy');
    }
  }

  async crear(dto: Partial<Emergencia> | object, usuarioId?: string): Promise<Emergencia> {
    this.validarFecha((dto as { fecha?: string }).fecha);
    return super.crear(dto, usuarioId);
  }

  async editar(id: string, dto: Partial<Emergencia> | object, usuarioId?: string): Promise<Emergencia> {
    this.validarFecha((dto as { fecha?: string }).fecha);
    return super.editar(id, dto, usuarioId);
  }
}

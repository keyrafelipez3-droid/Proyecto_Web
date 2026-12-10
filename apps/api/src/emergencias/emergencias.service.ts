import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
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
    if ((dto as { estado?: string }).estado === 'cerrada') await this.impedirCierre(id);
    return super.editar(id, dto, usuarioId);
  }

  /** Una emergencia no se cierra mientras tenga pedidos por entregar: se perderían de vista. */
  private impedirCierre(id: string) {
    return this.impedirSi(
      'solicitudes',
      { emergenciaId: new Types.ObjectId(id), estado: { $in: ['pendiente', 'aprobada', 'parcial'] } },
      'Esta emergencia tiene {n} solicitud(es) en curso: entrégalas o cancélalas antes de cerrarla',
    );
  }

  async desactivar(id: string, usuarioId?: string): Promise<Emergencia> {
    await this.impedirCierre(id);
    return super.desactivar(id, usuarioId);
  }
}

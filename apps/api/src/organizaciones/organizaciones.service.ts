import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Organizacion } from './schemas/organizacion.schema';

@Injectable()
export class OrganizacionesService extends BaseCrudService<Organizacion> {
  protected readonly tabla = 'organizaciones';
  protected camposBusqueda = ['nombre', 'zona', 'responsable.nombre'];
  protected desactivacion = { estado: 'inactiva' };
  protected populate = [{ path: 'documentoId', select: 'url formato' }];
  protected filtrosPermitidos = ['zona'];
  protected referencias: Referencia[] = [
    { campo: 'usuarioId', coleccion: 'usuarios', etiqueta: 'La cuenta vinculada' },
    { campo: 'documentoId', coleccion: 'archivos', etiqueta: 'El documento', exigirActivo: false },
  ];

  constructor(@InjectModel(Organizacion.name) model: Model<Organizacion>, bitacora: BitacoraService) {
    super(model, bitacora);
  }

  async desactivar(id: string, usuarioId?: string): Promise<Organizacion> {
    await this.impedirSi(
      'solicitudes',
      { organizacionId: new Types.ObjectId(id), estado: { $in: ['pendiente', 'aprobada', 'parcial'] } },
      'Esta organización tiene {n} solicitud(es) en curso: complétalas o cancélalas antes de desactivarla',
    );
    return super.desactivar(id, usuarioId);
  }
}

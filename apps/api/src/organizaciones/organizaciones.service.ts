import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Organizacion } from './schemas/organizacion.schema';
import { evitarDuplicado } from '../common/duplicados';

type Datos = { nombre?: string; nitCi?: string; tipo?: string; geo?: { departamento?: string } } & object;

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

  private async sinDuplicar(dto: Datos, excluirId?: string) {
    const actual = excluirId ? await this.model.findById(excluirId).lean() : null;
    const dep = dto.geo?.departamento ?? actual?.geo?.departamento;
    await evitarDuplicado(
      this.model,
      { nombre: dto.nombre },
      // El mismo nombre en otro departamento puede ser otra organización (p. ej. "Hogar San José")
      { excluirId, filtro: { estado: { $ne: 'inactiva' } }, que: 'una organización', mismoNombre: (o) => !dep || !(o.geo as { departamento?: string })?.departamento || (o.geo as { departamento?: string }).departamento === dep },
    );
  }

  async crear(dto: Datos, usuarioId?: string): Promise<Organizacion> {
    await this.sinDuplicar(dto);
    return super.crear(dto, usuarioId);
  }

  async editar(id: string, dto: Datos, usuarioId?: string): Promise<Organizacion> {
    if (dto.nombre !== undefined) await this.sinDuplicar(dto, id);
    return super.editar(id, dto, usuarioId);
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

import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Convenio } from './schemas/convenio.schema';
import { CreateConvenioDto } from './dto/create-convenio.dto';
import { UpdateConvenioDto } from './dto/update-convenio.dto';

@Injectable()
export class ConveniosService extends BaseCrudService<Convenio> {
  protected readonly tabla = 'convenios';
  protected camposBusqueda = ['condiciones'];
  protected desactivacion = { activo: false };
  protected populate = [
    { path: 'donanteId', select: 'nombre tipo' },
    { path: 'productos.productoId', select: 'nombre unidad' },
    { path: 'archivoId', select: 'url formato' },
  ];
  protected filtrosPermitidos = ['donanteId', 'frecuencia', 'convenioOrigenId'];

  constructor(@InjectModel(Convenio.name) model: Model<Convenio>, bitacora: BitacoraService) {
    super(model, bitacora);
  }

  private validarVigencia(v?: { desde: string; hasta: string }) {
    if (v && new Date(v.hasta) < new Date(v.desde)) {
      throw new BadRequestException('La vigencia "hasta" no puede ser anterior a "desde"');
    }
  }

  async crear(dto: CreateConvenioDto, usuarioId?: string): Promise<Convenio> {
    this.validarVigencia(dto.vigencia);
    const creado = (await super.crear({ ...dto, version: 1, estado: 'vigente' }, usuarioId)) as Convenio & {
      _id: Types.ObjectId;
    };
    await this.model.updateOne({ _id: creado._id }, { convenioOrigenId: creado._id });
    return { ...creado, convenioOrigenId: creado._id };
  }

  async editar(id: string, dto: UpdateConvenioDto, usuarioId?: string): Promise<Convenio> {
    this.validarVigencia(dto.vigencia);
    return super.editar(id, dto, usuarioId);
  }

  /**
   * POST /api/convenios/:id/nueva-version
   * Copia el convenio con los cambios, sube version en 1 y marca el anterior como reemplazado.
   */
  async nuevaVersion(id: string, cambios: UpdateConvenioDto, usuarioId?: string): Promise<Convenio> {
    const anterior = await this.model.findById(id).lean();
    if (!anterior) throw new BadRequestException(`No existe el convenio ${id}`);
    if (anterior.estado !== 'vigente') {
      throw new BadRequestException('Solo se puede crear una nueva versión de un convenio vigente');
    }
    this.validarVigencia(cambios.vigencia);
    const { _id, createdAt, updatedAt, ...base } = anterior as typeof anterior & {
      _id: Types.ObjectId;
      createdAt?: Date;
      updatedAt?: Date;
    };
    const nueva = await this.model.create({
      ...base,
      ...cambios,
      version: anterior.version + 1,
      convenioOrigenId: anterior.convenioOrigenId ?? _id,
      estado: 'vigente',
    });
    await this.model.updateOne({ _id }, { estado: 'reemplazado' });
    await this.bitacora.registrar(usuarioId, 'editar', this.tabla, _id);
    await this.bitacora.registrar(usuarioId, 'crear', this.tabla, nueva._id);
    return nueva.toObject();
  }

  /** Todas las versiones de un convenio, de la más nueva a la más vieja. */
  async historial(id: string) {
    const conv = await this.buscarPorId(id);
    const origen = conv.convenioOrigenId ?? (conv as unknown as { _id: Types.ObjectId })._id;
    return this.model.find({ convenioOrigenId: origen }).sort({ version: -1 }).lean();
  }

  /** Convenios vigentes que vencen en los próximos N días. */
  porVencer(dias: number) {
    const hoy = new Date();
    const limite = new Date(hoy.getTime() + dias * 24 * 60 * 60 * 1000);
    return this.model
      .find({ estado: 'vigente', activo: true, 'vigencia.hasta': { $gte: hoy, $lte: limite } })
      .populate('donanteId', 'nombre')
      .sort({ 'vigencia.hasta': 1 })
      .lean();
  }
}

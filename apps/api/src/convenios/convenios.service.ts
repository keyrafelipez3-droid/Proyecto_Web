import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Convenio } from './schemas/convenio.schema';
import { CreateConvenioDto } from './dto/create-convenio.dto';
import { UpdateConvenioDto } from './dto/update-convenio.dto';
import { inicioDeHoy } from '../common/fechas';
import { enTransaccion } from '../common/transaccion';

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
  protected referencias: Referencia[] = [
    { campo: 'donanteId', coleccion: 'donantes', etiqueta: 'El donante' },
    { campo: 'productos.productoId', coleccion: 'productos', etiqueta: 'Un producto del convenio' },
    { campo: 'archivoId', coleccion: 'archivos', etiqueta: 'El documento del convenio', exigirActivo: false },
  ];

  constructor(@InjectModel(Convenio.name) model: Model<Convenio>, bitacora: BitacoraService,
    @InjectConnection() private readonly connection: Connection) {
    super(model, bitacora);
  }

  async marcarVencidos() {
    await this.model.updateMany({ estado: 'vigente', 'vigencia.hasta': { $lt: inicioDeHoy() } }, { $set: { estado: 'vencido' } });
  }

  async listar(query: Parameters<BaseCrudService<Convenio>['listar']>[0]) {
    await this.marcarVencidos();
    return super.listar(query);
  }

  async buscarPorId(id: string): Promise<Convenio> {
    await this.marcarVencidos();
    return super.buscarPorId(id);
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

  async editar(_id: string, _dto: UpdateConvenioDto, _usuarioId?: string): Promise<Convenio> {
    // Evita que el botón genérico Editar se salte el historial obligatorio del convenio.
    throw new BadRequestException('Los convenios se modifican creando una nueva versión desde la opción Nueva versión');
  }

  async nuevaVersion(id: string, cambios: UpdateConvenioDto, usuarioId?: string): Promise<Convenio> {
    return enTransaccion(this.connection, async (session) => {
      const anterior = await this.model.findById(id).session(session ?? null);
      if (!anterior) throw new BadRequestException(`No existe el convenio ${id}`);
      if (anterior.estado !== 'vigente') {
        throw new BadRequestException('Solo se puede crear una nueva versión de un convenio vigente');
      }
      if (cambios.donanteId && String(cambios.donanteId) !== String(anterior.donanteId)) {
        throw new BadRequestException('No se puede cambiar de donante en una nueva versión del mismo convenio');
      }
      this.validarVigencia(cambios.vigencia);
      const { _id, createdAt, updatedAt, ...base } = anterior.toObject() as typeof anterior & {
        _id: Types.ObjectId;
        createdAt?: Date;
        updatedAt?: Date;
      };
      const [nueva] = await this.model.create([{
        ...base,
        ...cambios,
        version: anterior.version + 1,
        convenioOrigenId: anterior.convenioOrigenId ?? _id,
        estado: 'vigente',
      }], { session });
      const resultado = await this.model.updateOne({ _id, estado: 'vigente' }, { estado: 'reemplazado' }, { session });
      if (resultado.modifiedCount !== 1) {
        throw new BadRequestException('El convenio cambió mientras creabas la versión: vuelve a cargar el listado');
      }
      await this.bitacora.registrar(usuarioId, 'editar', this.tabla, _id, session);
      await this.bitacora.registrar(usuarioId, 'crear', this.tabla, nueva._id, session);
      return nueva.toObject();
    });
  }

  async historial(id: string) {
    const conv = await this.buscarPorId(id);
    const origen = conv.convenioOrigenId ?? (conv as unknown as { _id: Types.ObjectId })._id;
    return this.model.find({ convenioOrigenId: origen }).sort({ version: -1 }).lean();
  }

  async porVencer(dias: number) {
    await this.marcarVencidos();
    const hoy = inicioDeHoy();
    const limite = new Date(hoy.getTime() + dias * 24 * 60 * 60 * 1000);
    return this.model
      .find({ estado: 'vigente', activo: true, 'vigencia.hasta': { $gte: hoy, $lte: limite } })
      .populate('donanteId', 'nombre')
      .sort({ 'vigencia.hasta': 1 })
      .lean();
  }
}

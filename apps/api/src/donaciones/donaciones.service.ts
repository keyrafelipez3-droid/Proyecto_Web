import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { BaseCrudService, Referencia } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { enTransaccion } from '../common/transaccion';
import { LotesService } from '../lotes/lotes.service';
import { Lote } from '../lotes/schemas/lote.schema';
import { Donacion } from './schemas/donacion.schema';
import { CreateDonacionDto, RecibirDonacionDto } from './dto/create-donacion.dto';
import { UpdateDonacionDto } from './dto/update-donacion.dto';
import { AnunciarDonacionDto } from '../portal/dto/anunciar-donacion.dto';
import { hoyLocal } from '../common/fechas';

@Injectable()
export class DonacionesService extends BaseCrudService<Donacion> {
  protected readonly tabla = 'donaciones';
  protected camposBusqueda = ['observaciones'];
  protected desactivacion = { activo: false };
  protected populate = [
    { path: 'donanteId', select: 'nombre tipo' },
    { path: 'ubicacionId', select: 'nombre tipo' },
    { path: 'campanaId', select: 'nombre campana' },
    { path: 'convenioId', select: 'version vigencia estado archivoId', populate: { path: 'archivoId', select: 'url formato' } },
    { path: 'voluntarioId', select: 'nombre' },
    { path: 'rechazos.productoId', select: 'nombre unidad' },
    { path: 'archivos', select: 'url tipo formato' },
  ];
  protected filtrosPermitidos = ['donanteId', 'ubicacionId', 'punto', 'campanaId', 'convenioId'];
  protected referencias: Referencia[] = [
    { campo: 'donanteId', coleccion: 'donantes', etiqueta: 'El donante' },
    { campo: 'ubicacionId', coleccion: 'ubicaciones', etiqueta: 'La ubicación de recepción' },
    { campo: 'campanaId', coleccion: 'ubicaciones', etiqueta: 'El punto de acopio (campaña)' },
    { campo: 'convenioId', coleccion: 'convenios', etiqueta: 'El convenio' },
    { campo: 'voluntarioId', coleccion: 'usuarios', etiqueta: 'El voluntario' },
    { campo: 'rechazos.productoId', coleccion: 'productos', etiqueta: 'El producto rechazado', exigirActivo: false },
    { campo: 'archivos', coleccion: 'archivos', etiqueta: 'El archivo', exigirActivo: false },
  ];

  constructor(
    @InjectModel(Donacion.name) model: Model<Donacion>,
    @InjectModel(Lote.name) private readonly lotesModel: Model<Lote>,
    bitacora: BitacoraService,
    private readonly lotes: LotesService,
    @InjectConnection() private readonly connection: Connection,
  ) {
    super(model, bitacora);
  }

  private validarEstado(estado?: string) {
    if (estado === 'recibida' || estado === 'rechazada') {
      throw new BadRequestException('Una donación solo pasa a recibida o rechazada con la recepción (botón Recibir)');
    }
  }

  /** El convenio de una donación tiene que ser del mismo donante y estar vigente. */
  private async validarConvenio(convenioId?: string, donanteId?: string) {
    if (!convenioId) return;
    const conv = await this.connection.collection('convenios').findOne({ _id: new Types.ObjectId(convenioId) });
    if (!conv) throw new BadRequestException('El convenio no existe');
    if (donanteId && String(conv.donanteId) !== String(donanteId)) {
      throw new BadRequestException('El convenio elegido es de otro donante');
    }
    if (conv.estado !== 'vigente' || conv.activo === false) {
      throw new BadRequestException(`El convenio está ${conv.activo === false ? 'desactivado' : conv.estado}: elige la versión vigente`);
    }
  }

  async crear(dto: CreateDonacionDto, usuarioId?: string): Promise<Donacion> {
    this.validarEstado(dto.estado);
    await this.validarConvenio(dto.convenioId, dto.donanteId);
    return super.crear({ ...dto, voluntarioId: dto.voluntarioId ?? usuarioId }, usuarioId);
  }

  async anunciar(donanteId: Types.ObjectId, dto: AnunciarDonacionDto, usuarioId: string): Promise<Donacion> {
    const lugar = await this.connection.collection('ubicaciones').findOne({ _id: new Types.ObjectId(dto.ubicacionId), activo: true, tipo: { $in: ['bodega', 'acopio'] } });
    if (!lugar) throw new BadRequestException('El lugar de entrega no existe o ya no recibe donaciones');
    if (dto.fecha.slice(0, 10) < hoyLocal()) throw new BadRequestException('La fecha de entrega no puede ser anterior a hoy');
    return super.crear({ ...dto, donanteId, estado: 'anunciada' }, usuarioId);
  }

  async editar(id: string, dto: UpdateDonacionDto, usuarioId?: string): Promise<Donacion> {
    this.validarEstado(dto.estado);
    const actual = await this.model.findById(id).lean();
    if (!actual) throw new NotFoundException(`No existe la donación ${id}`);
    if (actual.estado === 'recibida' || actual.estado === 'rechazada') {
      throw new BadRequestException(`La donación ya está ${actual.estado} y no se puede editar`);
    }
    if (!actual.activo) throw new BadRequestException('La donación está desactivada y no se puede editar');
    if (dto.convenioId && String(dto.convenioId) !== String(actual.convenioId ?? '')) {
      await this.validarConvenio(dto.convenioId, dto.donanteId ?? String(actual.donanteId));
    }
    return super.editar(id, dto, usuarioId);
  }

  async recibir(id: string, dto: RecibirDonacionDto, usuarioId: string) {
    return enTransaccion(this.connection, async (session) => {
      const donacion = await this.model.findById(id).session(session ?? null);
      if (!donacion) throw new NotFoundException(`No existe la donación ${id}`);
      if (donacion.estado === 'recibida' || donacion.estado === 'rechazada') {
        throw new BadRequestException(`La donación ya está ${donacion.estado}`);
      }
      if (!donacion.activo) throw new BadRequestException('La donación está desactivada: no se puede recibir');
      if (dto.lotes.length === 0 && (dto.rechazos?.length ?? 0) === 0) {
        throw new BadRequestException('Indica al menos un lote recibido o un producto rechazado');
      }
      if (dto.lotes.length > 0 && !(dto.pesoKg && dto.pesoKg > 0)) {
        throw new BadRequestException('Indica el peso total recibido (kg)');
      }
      const lotes: Lote[] = [];
      for (const l of dto.lotes) {
        lotes.push(
          await this.lotes.crear(
            { ...l, origen: { tipo: 'donacion', id }, ubicacionId: l.ubicacionId ?? String(donacion.ubicacionId) },
            usuarioId,
            session,
          ),
        );
      }
      donacion.estado = dto.lotes.length > 0 ? 'recibida' : 'rechazada';
      if (dto.pesoKg !== undefined) donacion.pesoKg = dto.pesoKg;
      if (dto.rechazos?.length) {
        await this.validarReferencias({ rechazos: dto.rechazos, archivos: dto.archivos });
      }
      if (dto.rechazos) {
        donacion.rechazos.push(
          ...dto.rechazos.map((r) => ({
            ...r,
            productoId: new Types.ObjectId(r.productoId),
            fotoId: r.fotoId ? new Types.ObjectId(r.fotoId) : undefined,
          })),
        );
      }
      if (dto.archivos) donacion.archivos.push(...dto.archivos.map((a) => new Types.ObjectId(a)));
      if (!donacion.voluntarioId) donacion.voluntarioId = new Types.ObjectId(usuarioId);
      await donacion.save({ session });
      await this.bitacora.registrar(usuarioId, 'editar', this.tabla, donacion._id, session);
      return { donacion: donacion.toObject(), lotes };
    });
  }

  lotesDeDonacion(id: string) {
    return this.lotesModel
      .find({ 'origen.tipo': 'donacion', 'origen.id': new Types.ObjectId(id) })
      .populate('productoId', 'nombre unidad')
      .lean();
  }

  async desactivar(id: string, usuarioId?: string): Promise<Donacion> {
    await this.impedirSi(
      'donaciones',
      { _id: new Types.ObjectId(id), estado: 'recibida' },
      'Esta donación ya generó lotes y no se puede desactivar: si hubo un error, corrige los lotes con un ajuste',
    );
    return super.desactivar(id, usuarioId);
  }
}

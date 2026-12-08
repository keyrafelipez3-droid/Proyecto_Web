import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, Model, Types } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { AvisosService } from '../avisos/avisos.service';
import { enTransaccion } from '../common/transaccion';
import { hoyCompacto } from '../common/fechas';
import { Lote } from '../lotes/schemas/lote.schema';
import { Movimiento } from '../movimientos/schemas/movimiento.schema';
import { Retiro } from './schemas/retiro.schema';
import { BuscarRetiroDto, CerrarRetiroDto, CrearRetiroDto } from './dto/retiro.dto';

@Injectable()
export class RetirosService extends BaseCrudService<Retiro> {
  protected readonly tabla = 'retiros';
  protected camposBusqueda = ['codigo', 'producto', 'loteFabricante', 'motivo'];
  protected populate = [
    { path: 'responsableId', select: 'nombre' },
    { path: 'documentoId', select: 'url formato' },
  ];
  protected filtrosPermitidos = ['productoId'];

  constructor(
    @InjectModel(Retiro.name) model: Model<Retiro>,
    @InjectModel(Lote.name) private readonly lotes: Model<Lote>,
    @InjectModel(Movimiento.name) private readonly movimientos: Model<Movimiento>,
    bitacora: BitacoraService,
    private readonly avisos: AvisosService,
    @InjectConnection() private readonly connection: Connection,
  ) {
    super(model, bitacora);
  }

  private filtroLotes(dto: BuscarRetiroDto) {
    const f: Record<string, unknown> = { productoId: new Types.ObjectId(dto.productoId) };
    if (dto.loteFabricante?.trim()) {
      // Sin distinguir mayúsculas ni espacios: "l2611 a" = "L2611A"
      const limpio = dto.loteFabricante.replace(/\s/g, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      f.loteFabricante = { $regex: `^${limpio.split('').join('\\s*')}$`, $options: 'i' };
    }
    if (dto.vencimiento) {
      const dia = new Date(`${dto.vencimiento.slice(0, 10)}T00:00:00.000Z`);
      f.vencimiento = { $gte: dia, $lt: new Date(dia.getTime() + 86400000) };
    }
    return f;
  }

  /** Qué afectaría el retiro, sin cambiar nada: lotes con stock y entregas ya hechas con esos lotes. */
  async vistaPrevia(dto: BuscarRetiroDto, session?: ClientSession) {
    const producto = await this.connection.collection('productos').findOne({ _id: new Types.ObjectId(dto.productoId) }, { session });
    if (!producto) throw new NotFoundException('El producto no existe');
    const lotes = await this.lotes
      .find(this.filtroLotes(dto))
      .populate('ubicacionId', 'nombre')
      .session(session ?? null)
      .lean();
    const ids = lotes.map((l) => l._id);
    const entregas = ids.length
      ? await this.connection
          .collection('entregas')
          .aggregate(
            [
              { $match: { activo: true, 'items.loteId': { $in: ids } } },
              { $lookup: { from: 'solicitudes', localField: 'solicitudId', foreignField: '_id', as: 's' } },
              { $lookup: { from: 'organizaciones', localField: 's.organizacionId', foreignField: '_id', as: 'o' } },
              { $lookup: { from: 'emergencias', localField: 's.emergenciaId', foreignField: '_id', as: 'e' } },
              {
                $project: {
                  codigo: 1,
                  fecha: 1,
                  recibidoPor: 1,
                  cantidad: {
                    $sum: { $map: { input: { $filter: { input: '$items', cond: { $in: ['$$this.loteId', ids] } } }, in: '$$this.cantidad' } },
                  },
                  organizacionId: { $arrayElemAt: ['$o._id', 0] },
                  organizacion: { $arrayElemAt: ['$o.nombre', 0] },
                  responsable: { $arrayElemAt: ['$o.responsable', 0] },
                  emergencia: { $arrayElemAt: ['$e', 0] },
                },
              },
              { $sort: { fecha: -1 } },
            ],
            { session },
          )
          .toArray()
      : [];
    return {
      producto: { _id: producto._id, nombre: producto.nombre, unidad: producto.unidad },
      lotes: lotes.map((l) => ({
        loteId: l._id,
        codigo: l.codigo,
        loteFabricante: l.loteFabricante,
        vencimiento: l.vencimiento,
        disponible: l.disponible,
        ubicacion: (l.ubicacionId as unknown as { nombre?: string } | null)?.nombre,
        retenido: Boolean(l.retenido),
      })),
      entregas: entregas.map((e) => ({
        entregaId: e._id,
        codigo: e.codigo,
        fecha: e.fecha,
        cantidad: e.cantidad,
        organizacionId: e.organizacionId,
        beneficiario: e.organizacion ?? (e.emergencia ? `Emergencia: ${e.emergencia.tipo} · ${e.emergencia.zona}` : '—'),
        contacto: e.responsable?.nombre ?? e.emergencia?.autoridad?.nombre ?? e.recibidoPor?.nombre,
        telefono: e.responsable?.telefono ?? e.emergencia?.autoridad?.telefono ?? e.recibidoPor?.telefono,
      })),
      totalEnBodega: lotes.reduce((s, l) => s + (l.disponible ?? 0), 0),
      totalEntregado: entregas.reduce((s, e) => s + (e.cantidad ?? 0), 0),
    };
  }

  private async siguienteCodigo(session?: ClientSession) {
    const prefijo = `R-${hoyCompacto()}-`;
    const ultimo = await this.model.findOne({ codigo: { $regex: `^${prefijo}` } }).sort({ codigo: -1 }).session(session ?? null).lean();
    const n = ultimo ? Number(ultimo.codigo.slice(prefijo.length)) + 1 : 1;
    return `${prefijo}${String(n).padStart(3, '0')}`;
  }

  async crearRetiro(dto: CrearRetiroDto, usuarioId: string) {
    const retiro = await enTransaccion(this.connection, async (session) => {
      const vista = await this.vistaPrevia(dto, session);
      if (vista.lotes.length === 0) throw new BadRequestException('Ningún lote coincide con ese producto, lote del fabricante y vencimiento');
      const [r] = await this.model.create(
        [
          {
            codigo: await this.siguienteCodigo(session),
            productoId: new Types.ObjectId(dto.productoId),
            producto: vista.producto.nombre,
            loteFabricante: dto.loteFabricante?.trim() || undefined,
            vencimiento: dto.vencimiento ? new Date(`${dto.vencimiento.slice(0, 10)}T00:00:00.000Z`) : undefined,
            motivo: dto.motivo.trim(),
            origenAviso: dto.origenAviso,
            documentoId: dto.documentoId ? new Types.ObjectId(dto.documentoId) : undefined,
            responsableId: new Types.ObjectId(usuarioId),
            lotes: vista.lotes.filter((l) => !l.retenido),
            entregas: vista.entregas,
          },
        ],
        { session },
      );
      await this.lotes.updateMany(
        { _id: { $in: vista.lotes.filter((l) => !l.retenido).map((l) => l.loteId) } },
        { $set: { retenido: true, retiroId: r._id } },
        { session },
      );
      await this.bitacora.registrar(usuarioId, 'retener', this.tabla, r._id, session, {
        detalle: `${vista.lotes.length} lote(s) retenidos; ${vista.entregas.length} entrega(s) a avisar`,
      });
      return r.toObject();
    });
    const texto = `Retiro ${retiro.codigo}: ${retiro.producto}${retiro.loteFabricante ? `, lote ${retiro.loteFabricante}` : ''}. Motivo: ${retiro.motivo}.`;
    await this.avisos.aRoles(['coordinador', 'voluntario'], {
      titulo: `Retiro de producto: ${retiro.producto}`,
      texto: `${texto} Los lotes en bodega quedaron bloqueados. Hay ${retiro.entregas.length} entrega(s) que avisar.`,
      enlace: `/retiros/${retiro._id}`,
      tipo: 'peligro',
    });
    for (const e of retiro.entregas) {
      await this.avisos.aOrganizacion(e.organizacionId, {
        titulo: `URGENTE: no consumir ${retiro.producto}`,
        texto: `${texto} En la entrega ${e.codigo} recibieron ${e.cantidad}. Separen el producto, no lo repartan y comuníquense con el Banco de Alimentos.`,
        tipo: 'peligro',
      });
    }
    return retiro;
  }

  async marcarAvisada(id: string, entregaId: string, nota: string | undefined, usuario: { sub: string; nombre: string }) {
    const r = await this.model.findOneAndUpdate(
      { _id: id, 'entregas.entregaId': new Types.ObjectId(entregaId) },
      { $set: { 'entregas.$.avisadaEn': new Date(), 'entregas.$.avisadaPor': usuario.nombre, 'entregas.$.nota': nota?.trim() || undefined } },
      { new: true },
    );
    if (!r) throw new NotFoundException('Esa entrega no está en el retiro');
    await this.bitacora.registrar(usuario.sub, 'editar', this.tabla, id, undefined, { detalle: `Avisada la entrega ${entregaId}` });
    return r.toObject();
  }

  async cerrar(id: string, dto: CerrarRetiroDto, usuarioId: string) {
    return enTransaccion(this.connection, async (session) => {
      const r = await this.model.findById(id).session(session ?? null);
      if (!r) throw new NotFoundException('El retiro no existe');
      if (r.estado === 'cerrado') throw new BadRequestException('El retiro ya está cerrado');
      if (dto.cierre === 'merma' && r.entregas.some((e) => !e.avisadaEn)) {
        throw new BadRequestException('Antes de cerrar, confirma que avisaste a todas las organizaciones que recibieron el producto');
      }
      const lotes = await this.lotes.find({ retiroId: r._id }).session(session ?? null);
      for (const lote of lotes) {
        if (dto.cierre === 'merma' && lote.disponible > 0) {
          await this.movimientos.create(
            [{ loteId: lote._id, tipo: 'merma', cantidad: lote.disponible, responsableId: new Types.ObjectId(usuarioId), motivo: `Retiro ${r.codigo}: ${r.motivo}`, fecha: new Date() }],
            { session },
          );
          lote.disponible = 0;
        }
        if (dto.cierre === 'liberado') {
          lote.retenido = false;
          lote.retiroId = undefined;
        }
        await lote.save({ session });
      }
      r.estado = 'cerrado';
      r.cierre = dto.cierre;
      r.fechaCierre = new Date();
      r.observacionesCierre = dto.observaciones?.trim() || undefined;
      await r.save({ session });
      await this.bitacora.registrar(usuarioId, dto.cierre === 'liberado' ? 'liberar' : 'editar', this.tabla, r._id, session, {
        detalle: dto.cierre === 'merma' ? `Cerrado: ${lotes.length} lote(s) dados de baja` : 'Cerrado: falsa alarma, lotes liberados',
      });
      return r.toObject();
    });
  }
}

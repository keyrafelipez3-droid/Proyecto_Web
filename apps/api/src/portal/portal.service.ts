import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { inicioDeHoy } from '../common/fechas';
import { DonacionesService } from '../donaciones/donaciones.service';
import { AnunciarDonacionDto } from './dto/anunciar-donacion.dto';

const r2 = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class PortalService {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly donaciones: DonacionesService,
  ) {}

  async puntosDonante() {
    return this.col('ubicaciones')
      .find({ activo: true, tipo: { $in: ['bodega', 'acopio'] } })
      .project({ nombre: 1, tipo: 1, zona: 1 })
      .sort({ tipo: 1, nombre: 1 })
      .toArray();
  }

  async anunciarDonacion(usuarioId: string, dto: AnunciarDonacionDto) {
    const d = await this.donanteDe(usuarioId);
    if (d.activo === false) throw new ForbiddenException('Tu ficha de donante está desactivada. Habla con el Banco de Alimentos.');
    return this.donaciones.anunciar(d._id, dto, usuarioId);
  }

  private col(n: string) {
    return this.connection.collection(n);
  }

  private async donanteDe(usuarioId: string) {
    const id = new Types.ObjectId(usuarioId);
    const d = await this.col('donantes').findOne({ usuarioId: id });
    if (d) return d;
    const u = await this.col('usuarios').findOne({ _id: id });
    if (!u) throw new ForbiddenException('Tu cuenta todavía no está vinculada a un donante. Pide al Banco que la vincule.');
    // El portal pide resumen, donaciones, aportes y convenios a la vez: con findOne + insertOne cada
    // petición creaba su propio donante (duplicados). El upsert es atómico y el índice único
    // { usuarioId } de donantes impide el segundo; si choca, se lee el que ganó.
    const ahora = new Date();
    try {
      const creado = await this.col('donantes').findOneAndUpdate(
        { usuarioId: id },
        { $setOnInsert: { tipo: 'persona', nombre: u.nombre, contacto: { email: u.email }, usuarioId: id, activo: true, createdAt: ahora, updatedAt: ahora } },
        { upsert: true, returnDocument: 'after' },
      );
      if (creado) return creado;
    } catch (e) {
      if ((e as { code?: number }).code !== 11000) throw e;
    }
    const existente = await this.col('donantes').findOne({ usuarioId: id });
    if (!existente) throw new ForbiddenException('No se pudo vincular tu cuenta a un donante. Inténtalo de nuevo.');
    return existente;
  }

  private async organizacionDe(usuarioId: string) {
    const o = await this.col('organizaciones').findOne({ usuarioId: new Types.ObjectId(usuarioId) });
    if (!o) throw new ForbiddenException('Tu cuenta todavía no está vinculada a una organización. Pide al Banco que la vincule.');
    return o;
  }

  async resumenDonante(usuarioId: string) {
    const d = await this.donanteDe(usuarioId);
    const donaciones = await this.col('donaciones').find({ donanteId: d._id, activo: true }).toArray();
    const recibidas = donaciones.filter((x) => x.estado === 'recibida');
    const [aportes] = await this.col('aportes')
      .aggregate([{ $match: { donanteId: d._id, activo: true } }, { $group: { _id: null, t: { $sum: '$monto' }, n: { $sum: 1 } } }])
      .toArray();
    const lotes = await this.col('lotes')
      .find({ 'origen.tipo': 'donacion', 'origen.id': { $in: donaciones.map((x) => x._id) } })
      .project({ _id: 1 })
      .toArray();
    const [entregado] = await this.col('entregas')
      .aggregate([
        { $match: { activo: true, 'items.loteId': { $in: lotes.map((l) => l._id) } } },
        { $unwind: '$items' },
        { $match: { 'items.loteId': { $in: lotes.map((l) => l._id) } } },
        { $group: { _id: null, cantidad: { $sum: '$items.cantidad' }, entregas: { $addToSet: '$_id' }, organizaciones: { $addToSet: '$solicitudId' } } },
      ])
      .toArray();
    const convenios = await this.col('convenios').countDocuments({ donanteId: d._id, estado: 'vigente', activo: true, 'vigencia.hasta': { $gte: inicioDeHoy() } });
    return {
      donante: { nombre: d.nombre, tipo: d.tipo },
      donaciones: donaciones.length,
      recibidas: recibidas.length,
      kgDonados: r2(recibidas.reduce((s, x) => s + (x.pesoKg ?? 0), 0)),
      aportesBs: r2(aportes?.t ?? 0),
      aportes: aportes?.n ?? 0,
      conveniosVigentes: convenios,
      impacto: {
        unidadesEntregadas: r2(entregado?.cantidad ?? 0),
        entregas: entregado?.entregas?.length ?? 0,
        solicitudesAtendidas: entregado?.organizaciones?.length ?? 0,
      },
    };
  }

  async donacionesDonante(usuarioId: string) {
    const d = await this.donanteDe(usuarioId);
    return this.col('donaciones')
      .aggregate([
        { $match: { donanteId: d._id, activo: true } },
        { $sort: { fecha: -1 } },
        { $lookup: { from: 'ubicaciones', localField: 'ubicacionId', foreignField: '_id', as: 'u' } },
        // Un producto puede quedar en varios lotes (por ejemplo, con distinto vencimiento): al donante se le
        // muestra una sola línea por producto con la cantidad sumada.
        {
          $lookup: {
            from: 'lotes',
            let: { id: '$_id' },
            pipeline: [
              { $match: { $expr: { $and: [{ $eq: ['$origen.id', '$$id'] }, { $eq: ['$origen.tipo', 'donacion'] }] } } },
              { $group: { _id: '$productoId', cantidad: { $sum: '$cantidad' }, lotes: { $sum: 1 } } },
              { $lookup: { from: 'productos', localField: '_id', foreignField: '_id', as: 'p' } },
              { $project: { _id: 0, cantidad: 1, lotes: 1, producto: { $arrayElemAt: ['$p.nombre', 0] }, unidad: { $arrayElemAt: ['$p.unidad', 0] } } },
              { $sort: { producto: 1 } },
            ],
            as: 'lotes',
          },
        },
        {
          $project: {
            fecha: 1,
            estado: 1,
            punto: 1,
            pesoKg: 1,
            observaciones: 1,
            ubicacion: { $arrayElemAt: ['$u.nombre', 0] },
            rechazos: { $size: { $ifNull: ['$rechazos', []] } },
            lotes: 1,
          },
        },
      ])
      .toArray();
  }

  async aportesDonante(usuarioId: string) {
    const d = await this.donanteDe(usuarioId);
    return this.col('aportes')
      .find({ donanteId: d._id, activo: true })
      .project({ fecha: 1, monto: 1, formaPago: 1 })
      .sort({ fecha: -1 })
      .toArray();
  }

  async conveniosDonante(usuarioId: string) {
    const d = await this.donanteDe(usuarioId);
    return this.col('convenios')
      .aggregate([
        { $match: { donanteId: d._id, activo: true } },
        { $sort: { version: -1 } },
        { $lookup: { from: 'archivos', localField: 'archivoId', foreignField: '_id', as: 'a' } },
        {
          $project: {
            version: 1,
            frecuencia: 1,
            vigencia: 1,
            estado: 1,
            condiciones: 1,
            pdf: { $arrayElemAt: ['$a.url', 0] },
          },
        },
      ])
      .toArray();
  }

  async resumenOrganizacion(usuarioId: string) {
    const o = await this.organizacionDe(usuarioId);
    const porEstado = await this.col('solicitudes')
      .aggregate([{ $match: { organizacionId: o._id } }, { $group: { _id: '$estado', n: { $sum: 1 } } }])
      .toArray();
    const solicitudes = await this.col('solicitudes').find({ organizacionId: o._id }).project({ _id: 1 }).toArray();
    const [ent] = await this.col('entregas')
      .aggregate([
        { $match: { activo: true, solicitudId: { $in: solicitudes.map((s) => s._id) } } },
        { $group: { _id: null, n: { $sum: 1 }, personas: { $sum: '$personas' }, ultima: { $max: '$fecha' } } },
      ])
      .toArray();
    return {
      organizacion: { nombre: o.nombre, tipo: o.tipo, zona: o.zona, estado: o.estado, personasAtendidas: o.personasAtendidas },
      solicitudes: Object.fromEntries(porEstado.map((x) => [x._id, x.n])),
      entregas: ent?.n ?? 0,
      personasBeneficiadas: ent?.personas ?? 0,
      ultimaEntrega: ent?.ultima ?? null,
    };
  }

  async entregasOrganizacion(usuarioId: string) {
    const o = await this.organizacionDe(usuarioId);
    const solicitudes = await this.col('solicitudes').find({ organizacionId: o._id }).project({ _id: 1 }).toArray();
    const entregas = await this.col('entregas')
      .aggregate([
        { $match: { activo: true, solicitudId: { $in: solicitudes.map((s) => s._id) } } },
        { $sort: { fecha: -1 } },
        { $unwind: '$items' },
        { $lookup: { from: 'productos', localField: 'items.productoId', foreignField: '_id', as: 'p' } },
        {
          $group: {
            _id: '$_id',
            codigo: { $first: '$codigo' },
            fecha: { $first: '$fecha' },
            personas: { $first: '$personas' },
            recibidoPor: { $first: '$recibidoPor.nombre' },
            items: { $push: { producto: { $arrayElemAt: ['$p.nombre', 0] }, unidad: { $arrayElemAt: ['$p.unidad', 0] }, cantidad: '$items.cantidad' } },
          },
        },
        { $sort: { fecha: -1 } },
      ])
      .toArray();
    return entregas.map((e) => {
      const porProducto = new Map<string, { producto: string; unidad: string; cantidad: number }>();
      for (const i of e.items) {
        const k = `${i.producto}|${i.unidad}`;
        const actual = porProducto.get(k) ?? { producto: i.producto, unidad: i.unidad, cantidad: 0 };
        actual.cantidad = r2(actual.cantidad + i.cantidad);
        porProducto.set(k, actual);
      }
      return { ...e, items: [...porProducto.values()] };
    });
  }
}

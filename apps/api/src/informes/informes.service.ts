import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { efectoEnDisponible, TipoMovimiento } from '../movimientos/schemas/movimiento.schema';

export interface Rango {
  desde?: string;
  hasta?: string;
}

function filtroFechas(r: Rango): Record<string, Date> | undefined {
  const f: Record<string, Date> = {};
  if (r.desde) {
    const d = new Date(`${r.desde}T00:00:00.000Z`);
    if (Number.isNaN(d.getTime())) throw new BadRequestException('"desde" no es una fecha válida (AAAA-MM-DD)');
    f.$gte = d;
  }
  if (r.hasta) {
    const h = new Date(`${r.hasta}T23:59:59.999Z`);
    if (Number.isNaN(h.getTime())) throw new BadRequestException('"hasta" no es una fecha válida (AAAA-MM-DD)');
    f.$lte = h;
  }
  if (f.$gte && f.$lte && f.$gte > f.$lte) throw new BadRequestException('"desde" no puede ser posterior a "hasta"');
  return Object.keys(f).length ? f : undefined;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class InformesService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  private col(n: string) {
    return this.connection.collection(n);
  }

  async donacionesPorDonante(r: Rango) {
    const fecha = filtroFechas(r);
    const filas = await this.col('donaciones')
      .aggregate([
        { $match: { activo: true, ...(fecha ? { fecha } : {}) } },
        {
          $group: {
            _id: '$donanteId',
            donaciones: { $sum: 1 },
            recibidas: { $sum: { $cond: [{ $eq: ['$estado', 'recibida'] }, 1, 0] } },
            kg: { $sum: { $cond: [{ $eq: ['$estado', 'recibida'] }, '$pesoKg', 0] } },
            rechazos: { $sum: { $size: { $ifNull: ['$rechazos', []] } } },
            ultima: { $max: '$fecha' },
          },
        },
        { $lookup: { from: 'donantes', localField: '_id', foreignField: '_id', as: 'd' } },
        { $unwind: '$d' },
        {
          $project: {
            _id: 0,
            donante: '$d.nombre',
            tipo: '$d.tipo',
            donaciones: 1,
            recibidas: 1,
            kg: 1,
            rechazos: 1,
            ultima: 1,
          },
        },
        { $sort: { kg: -1 } },
      ])
      .toArray();
    const aportes = await this.col('aportes')
      .aggregate([
        { $match: { activo: true, ...(fecha ? { fecha } : {}) } },
        { $group: { _id: '$donanteId', monto: { $sum: '$monto' } } },
        { $lookup: { from: 'donantes', localField: '_id', foreignField: '_id', as: 'd' } },
        { $unwind: '$d' },
        { $project: { _id: 0, donante: '$d.nombre', tipo: '$d.tipo', monto: 1 } },
      ])
      .toArray();
    const montoPor = new Map(aportes.map((a) => [a.donante, a.monto]));
    for (const f of filas) f.aportesBs = r2(montoPor.get(f.donante) ?? 0);
    for (const a of aportes) {
      if (!filas.find((f) => f.donante === a.donante)) {
        filas.push({ donante: a.donante, tipo: a.tipo, donaciones: 0, recibidas: 0, kg: 0, rechazos: 0, ultima: null, aportesBs: r2(a.monto) });
      }
    }
    return {
      titulo: 'Donaciones por donante',
      columnas: [
        { clave: 'donante', titulo: 'Donante' },
        { clave: 'tipo', titulo: 'Tipo' },
        { clave: 'donaciones', titulo: 'Donaciones', numero: true },
        { clave: 'recibidas', titulo: 'Recibidas', numero: true },
        { clave: 'kg', titulo: 'Kg recibidos', numero: true },
        { clave: 'rechazos', titulo: 'Productos rechazados', numero: true },
        { clave: 'aportesBs', titulo: 'Aportes (Bs)', numero: true },
        { clave: 'ultima', titulo: 'Última donación', fecha: true },
      ],
      filas: filas.map((f) => ({ ...f, kg: r2(f.kg) })),
      totales: {
        donaciones: filas.reduce((s, f) => s + f.donaciones, 0),
        recibidas: filas.reduce((s, f) => s + f.recibidas, 0),
        kg: r2(filas.reduce((s, f) => s + f.kg, 0)),
        rechazos: filas.reduce((s, f) => s + f.rechazos, 0),
        aportesBs: r2(filas.reduce((s, f) => s + (f.aportesBs ?? 0), 0)),
      },
    };
  }

  async entregasPorBeneficiario(r: Rango) {
    const fecha = filtroFechas(r);
    const filas = await this.col('entregas')
      .aggregate([
        { $match: { activo: true, ...(fecha ? { fecha } : {}) } },
        { $lookup: { from: 'solicitudes', localField: 'solicitudId', foreignField: '_id', as: 's' } },
        { $unwind: '$s' },
        { $lookup: { from: 'organizaciones', localField: 's.organizacionId', foreignField: '_id', as: 'o' } },
        { $lookup: { from: 'emergencias', localField: 's.emergenciaId', foreignField: '_id', as: 'e' } },
        {
          $addFields: {
            beneficiario: {
              $cond: [
                { $gt: [{ $size: '$o' }, 0] },
                { $arrayElemAt: ['$o.nombre', 0] },
                { $concat: ['Emergencia: ', { $arrayElemAt: ['$e.tipo', 0] }, ' · ', { $arrayElemAt: ['$e.zona', 0] }] },
              ],
            },
            tipo: { $cond: [{ $gt: [{ $size: '$o' }, 0] }, { $arrayElemAt: ['$o.tipo', 0] }, 'emergencia'] },
            cantidadTotal: { $sum: '$items.cantidad' },
          },
        },
        {
          $group: {
            _id: '$beneficiario',
            tipo: { $first: '$tipo' },
            entregas: { $sum: 1 },
            personas: { $sum: '$personas' },
            cantidad: { $sum: '$cantidadTotal' },
            ultima: { $max: '$fecha' },
          },
        },
        { $project: { _id: 0, beneficiario: '$_id', tipo: 1, entregas: 1, personas: 1, cantidad: 1, ultima: 1 } },
        { $sort: { personas: -1 } },
      ])
      .toArray();
    return {
      titulo: 'Entregas por beneficiario',
      columnas: [
        { clave: 'beneficiario', titulo: 'Beneficiario' },
        { clave: 'tipo', titulo: 'Tipo' },
        { clave: 'entregas', titulo: 'Entregas', numero: true },
        { clave: 'personas', titulo: 'Personas beneficiadas', numero: true },
        { clave: 'cantidad', titulo: 'Unidades entregadas', numero: true },
        { clave: 'ultima', titulo: 'Última entrega', fecha: true },
      ],
      filas: filas.map((f) => ({ ...f, cantidad: r2(f.cantidad) })),
      totales: {
        entregas: filas.reduce((s, f) => s + f.entregas, 0),
        personas: filas.reduce((s, f) => s + f.personas, 0),
        cantidad: r2(filas.reduce((s, f) => s + f.cantidad, 0)),
      },
    };
  }

  async kardex(productoId: string, r: Rango) {
    if (!productoId || !Types.ObjectId.isValid(productoId)) throw new BadRequestException('Elige un producto (productoId)');
    const producto = await this.col('productos').findOne({ _id: new Types.ObjectId(productoId) });
    if (!producto) throw new BadRequestException('El producto no existe');
    const lotes = await this.col('lotes').find({ productoId: producto._id }).project({ codigo: 1 }).toArray();
    const codigo = new Map(lotes.map((l) => [String(l._id), l.codigo as string]));
    const fecha = filtroFechas(r);
    const movs = await this.col('movimientos')
      .find({ loteId: { $in: lotes.map((l) => l._id) } })
      .sort({ fecha: 1, _id: 1 })
      .toArray();
    let saldo = 0;
    const filas: Record<string, unknown>[] = [];
    let saldoInicial = 0;
    for (const m of movs) {
      const efecto = efectoEnDisponible(m.tipo as TipoMovimiento, m.cantidad);
      saldo = r2(saldo + efecto);
      if (fecha?.$gte && m.fecha < fecha.$gte) {
        saldoInicial = saldo;
        continue;
      }
      if (fecha?.$lte && m.fecha > fecha.$lte) break;
      filas.push({
        fecha: m.fecha,
        lote: codigo.get(String(m.loteId)),
        tipo: m.tipo,
        entrada: efecto > 0 ? efecto : 0,
        salida: efecto < 0 ? -efecto : 0,
        saldo,
        motivo: m.motivo ?? '',
      });
    }
    return {
      titulo: `Kardex de ${producto.nombre} (${producto.unidad})`,
      columnas: [
        { clave: 'fecha', titulo: 'Fecha', fechaHora: true },
        { clave: 'lote', titulo: 'Lote' },
        { clave: 'tipo', titulo: 'Movimiento' },
        { clave: 'entrada', titulo: 'Entrada', numero: true },
        { clave: 'salida', titulo: 'Salida', numero: true },
        { clave: 'saldo', titulo: 'Saldo', numero: true },
        { clave: 'motivo', titulo: 'Motivo' },
      ],
      filas,
      totales: {
        entrada: r2(filas.reduce((s, f) => s + (f.entrada as number), 0)),
        salida: r2(filas.reduce((s, f) => s + (f.salida as number), 0)),
        saldo: filas.length ? (filas[filas.length - 1].saldo as number) : saldoInicial,
      },
      saldoInicial,
    };
  }

  async alertas() {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const enSiete = new Date(hoy.getTime() + 7 * 86400000);
    const enTreinta = new Date(hoy.getTime() + 30 * 86400000);
    const [vencidos, porVencer, urgentes, convenios] = await Promise.all([
      this.col('lotes').countDocuments({ activo: true, disponible: { $gt: 0 }, vencimiento: { $lt: hoy } }),
      this.col('lotes').countDocuments({ activo: true, disponible: { $gt: 0 }, vencimiento: { $gte: hoy, $lte: enSiete } }),
      this.col('solicitudes').countDocuments({ prioridad: { $in: ['urgente', 'alta'] }, estado: { $in: ['pendiente', 'aprobada', 'parcial'] } }),
      this.col('convenios').countDocuments({ activo: true, estado: 'vigente', 'vigencia.hasta': { $gte: hoy, $lte: enTreinta } }),
    ]);
    const pendientes = await this.col('solicitudes').countDocuments({ estado: 'pendiente' });
    const alertas = [
      vencidos && { nivel: 'peligro', texto: `${vencidos} lote(s) vencido(s) con stock: regístralos como merma`, enlace: '/informes' },
      porVencer && { nivel: 'atencion', texto: `${porVencer} lote(s) vencen en los próximos 7 días: entrégalos primero`, enlace: '/lotes' },
      urgentes && { nivel: 'peligro', texto: `${urgentes} solicitud(es) urgentes o de prioridad alta sin completar`, enlace: '/solicitudes' },
      pendientes && { nivel: 'info', texto: `${pendientes} solicitud(es) esperan aprobación`, enlace: '/solicitudes' },
      convenios && { nivel: 'atencion', texto: `${convenios} convenio(s) vencen en 30 días: renuévalos`, enlace: '/convenios' },
    ].filter(Boolean);
    const acopios = await this.col('ubicaciones')
      .find({ tipo: 'acopio', activo: true, 'campana.nombre': { $exists: true } })
      .toArray();
    const campanas: Record<string, unknown>[] = [];
    for (const u of acopios) {
      const [r] = await this.col('donaciones')
        .aggregate([
          { $match: { activo: true, estado: 'recibida', $or: [{ campanaId: u._id }, { ubicacionId: u._id }] } },
          { $group: { _id: null, kg: { $sum: '$pesoKg' }, n: { $sum: 1 } } },
        ])
        .toArray();
      const fin = u.campana.fechaFin ? new Date(u.campana.fechaFin) : null;
      campanas.push({
        _id: u._id,
        nombre: u.campana.nombre,
        lugar: u.nombre,
        metaKg: u.campana.metaKg ?? 0,
        kgRecibidos: r2(r?.kg ?? 0),
        donaciones: r?.n ?? 0,
        fechaInicio: u.campana.fechaInicio ?? null,
        fechaFin: fin,
        diasRestantes: fin ? Math.ceil((fin.getTime() - hoy.getTime()) / 86400000) : null,
      });
    }
    return { alertas, campanas };
  }

  async tendencia(meses = 6) {
    const desde = new Date();
    desde.setUTCDate(1);
    desde.setUTCHours(0, 0, 0, 0);
    desde.setUTCMonth(desde.getUTCMonth() - (meses - 1));
    const porMes = async (coleccion: string, match: object, campo: string) => {
      const filas = await this.col(coleccion)
        .aggregate([
          { $match: { ...match, fecha: { $gte: desde } } },
          { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$fecha' } }, total: { $sum: campo } } },
        ])
        .toArray();
      return new Map(filas.map((f) => [f._id as string, r2(f.total)]));
    };
    const kg = await porMes('donaciones', { activo: true, estado: 'recibida' }, '$pesoKg');
    const personas = await porMes('entregas', { activo: true }, '$personas');
    const resultado: { mes: string; kgRecibidos: number; personasBeneficiadas: number }[] = [];
    for (let i = 0; i < meses; i++) {
      const d = new Date(desde);
      d.setUTCMonth(desde.getUTCMonth() + i);
      const mes = d.toISOString().slice(0, 7);
      resultado.push({ mes, kgRecibidos: kg.get(mes) ?? 0, personasBeneficiadas: personas.get(mes) ?? 0 });
    }
    return resultado;
  }

  async inventario() {
    const hoy = new Date();
    const filas = await this.col('lotes')
      .aggregate([
        { $match: { activo: true, disponible: { $gt: 0 } } },
        { $lookup: { from: 'productos', localField: 'productoId', foreignField: '_id', as: 'p' } },
        { $unwind: '$p' },
        { $lookup: { from: 'categorias', localField: 'p.categoriaId', foreignField: '_id', as: 'c' } },
        { $lookup: { from: 'ubicaciones', localField: 'ubicacionId', foreignField: '_id', as: 'u' } },
        {
          $project: {
            _id: 0,
            producto: '$p.nombre',
            categoria: { $arrayElemAt: ['$c.nombre', 0] },
            lote: '$codigo',
            ubicacion: { $arrayElemAt: ['$u.nombre', 0] },
            disponible: 1,
            unidad: '$p.unidad',
            vencimiento: 1,
          },
        },
        { $sort: { producto: 1, vencimiento: 1 } },
      ])
      .toArray();
    for (const f of filas) {
      const dias = f.vencimiento ? Math.ceil((new Date(f.vencimiento).getTime() - hoy.getTime()) / 86400000) : null;
      f.estado = dias === null ? 'sin vencimiento' : dias < 0 ? 'vencido' : dias <= 30 ? `vence en ${dias} días` : 'vigente';
    }
    return {
      titulo: 'Inventario por lote',
      columnas: [
        { clave: 'producto', titulo: 'Producto' },
        { clave: 'categoria', titulo: 'Categoría' },
        { clave: 'lote', titulo: 'Lote' },
        { clave: 'ubicacion', titulo: 'Ubicación' },
        { clave: 'disponible', titulo: 'Disponible', numero: true },
        { clave: 'unidad', titulo: 'Unidad' },
        { clave: 'vencimiento', titulo: 'Vence', fecha: true },
        { clave: 'estado', titulo: 'Estado' },
      ],
      filas,
      totales: { lotes: filas.length },
    };
  }

  aCsv(informe: { columnas: { clave: string; titulo: string; fecha?: boolean; fechaHora?: boolean }[]; filas: Record<string, unknown>[] }) {
    const celda = (v: unknown, c: { fecha?: boolean; fechaHora?: boolean }) => {
      if (v === null || v === undefined) return '';
      if ((c.fecha || c.fechaHora) && v) {
        const d = new Date(String(v));
        v = c.fechaHora ? d.toISOString().replace('T', ' ').slice(0, 16) : d.toISOString().slice(0, 10);
      }
      let s = String(v);
      if (/^[=+\-@]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`;
      return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lineas = [
      informe.columnas.map((c) => celda(c.titulo, {})).join(';'),
      ...informe.filas.map((f) => informe.columnas.map((c) => celda(f[c.clave], c)).join(';')),
    ];
    return '﻿' + lineas.join('\r\n');
  }
}

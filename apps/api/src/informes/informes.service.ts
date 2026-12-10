import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { diaDe, diaLocal, fechaHoraLocal, hoyLocal, inicioDeHoy } from '../common/fechas';
import { efectoEnDisponible, TipoMovimiento } from '../movimientos/schemas/movimiento.schema';
import { DEPARTAMENTOS_BO, departamentoDesdeTexto } from '../common/geo';
import { etapasKilos } from '../common/kilos';
import { RANGOS_FRIO } from '../common/frio';

export interface Rango {
  desde?: string;
  hasta?: string;
}

const FORMATO_DIA = /^\d{4}-\d{2}-\d{2}$/;

function rangoDias(r: Rango): Rango | undefined {
  const validar = (v: string | undefined, nombre: string) => {
    if (!v) return undefined;
    if (!FORMATO_DIA.test(v) || Number.isNaN(new Date(`${v}T00:00:00.000Z`).getTime())) {
      throw new BadRequestException(`"${nombre}" no es una fecha válida (AAAA-MM-DD)`);
    }
    return v;
  };
  const desde = validar(r.desde, 'desde');
  const hasta = validar(r.hasta, 'hasta');
  if (desde && hasta && desde > hasta) throw new BadRequestException('"desde" no puede ser posterior a "hasta"');
  return desde || hasta ? { desde, hasta } : undefined;
}

function filtroDias(rango: Rango | undefined, campo = '$fecha') {
  if (!rango) return {};
  const dia = diaDe(campo);
  const condiciones = [
    ...(rango.desde ? [{ $gte: [dia, rango.desde] }] : []),
    ...(rango.hasta ? [{ $lte: [dia, rango.hasta] }] : []),
  ];
  return { $expr: { $and: condiciones } };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** La fecha de hace `dias` días en Bolivia, como AAAA-MM-DD */
const hoyMenos = (dias: number) => new Date(Date.parse(`${hoyLocal()}T00:00:00.000Z`) - dias * 86400000).toISOString().slice(0, 10);

@Injectable()
export class InformesService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  private col(n: string) {
    return this.connection.collection(n);
  }

  async donacionesPorDonante(r: Rango) {
    const rango = rangoDias(r);
    const filas = await this.col('donaciones')
      .aggregate([
        { $match: { activo: true, ...filtroDias(rango) } },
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
        { $match: { activo: true, ...filtroDias(rango) } },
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
    const rango = rangoDias(r);
    const filas = await this.col('entregas')
      .aggregate([
        { $match: { activo: true, ...filtroDias(rango) } },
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
    const rango = rangoDias(r);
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
      const dia = diaLocal(m.fecha);
      if (rango?.desde && dia < rango.desde) {
        saldoInicial = saldo;
        continue;
      }
      if (rango?.hasta && dia > rango.hasta) break;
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
    const hoy = inicioDeHoy();
    const enSiete = new Date(hoy.getTime() + 7 * 86400000);
    const enTreinta = new Date(hoy.getTime() + 30 * 86400000);
    const [vencidos, porVencer, urgentes, convenios] = await Promise.all([
      this.col('lotes').countDocuments({ activo: true, disponible: { $gt: 0 }, vencimiento: { $lt: hoy }, tipoFecha: { $ne: 'consumo_preferente' } }),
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
      ...(await this.alertasControl()),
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
    const [anio, mes] = hoyLocal().split('-').map(Number);
    const lista = Array.from({ length: meses }, (_, i) => {
      const d = new Date(Date.UTC(anio, mes - 1 - (meses - 1 - i), 1));
      return d.toISOString().slice(0, 7);
    });
    const desde = new Date(`${lista[0]}-01T00:00:00.000Z`);
    const porMes = async (coleccion: string, match: object, campo: string) => {
      const filas = await this.col(coleccion)
        .aggregate([
          { $match: { ...match, fecha: { $gte: desde } } },
          { $group: { _id: diaDe('$fecha', '%Y-%m'), total: { $sum: campo }, n: { $sum: 1 } } },
        ])
        .toArray();
      return new Map(filas.map((f) => [f._id as string, { total: r2(f.total), n: f.n as number }]));
    };
    const kg = await porMes('donaciones', { activo: true, estado: 'recibida' }, '$pesoKg');
    const personas = await porMes('entregas', { activo: true }, '$personas');
    return lista.map((m) => ({
      mes: m,
      kgRecibidos: kg.get(m)?.total ?? 0,
      donaciones: kg.get(m)?.n ?? 0,
      personasBeneficiadas: personas.get(m)?.total ?? 0,
      entregas: personas.get(m)?.n ?? 0,
    }));
  }

  /**
   * Quién está dónde en Bolivia. Cada registro cuenta en su departamento (el elegido o, si no hay,
   * el que se reconoce en su zona o dirección). Solo se dibuja un punto exacto para lugares
   * (organizaciones, centros de acopio, emergencias, empresas donantes); las personas
   * (donantes particulares y el equipo) se muestran solo como cantidad por departamento.
   */
  async mapa() {
    type Geo = { departamento?: string; municipio?: string; lat?: number; lng?: number };
    const valido = (d: unknown): d is string => typeof d === 'string' && (DEPARTAMENTOS_BO as readonly string[]).includes(d);
    const depDe = (geo: Geo | undefined, ...textos: (string | undefined)[]) =>
      valido(geo?.departamento) ? geo!.departamento! : departamentoDesdeTexto(geo?.municipio, ...textos);
    const conPunto = (geo: Geo | undefined) => typeof geo?.lat === 'number' && typeof geo?.lng === 'number';

    const [organizaciones, donantes, ubicaciones, emergencias, equipo] = await Promise.all([
      this.col('organizaciones')
        .find({ estado: { $ne: 'inactiva' } })
        .project({ nombre: 1, tipo: 1, zona: 1, geo: 1, personasAtendidas: 1, estado: 1 })
        .toArray(),
      this.col('donantes').find({ activo: true }).project({ nombre: 1, tipo: 1, direccion: 1, geo: 1 }).toArray(),
      this.col('ubicaciones').find({ activo: true }).project({ nombre: 1, tipo: 1, zona: 1, geo: 1 }).toArray(),
      this.col('emergencias').find({ estado: 'activa' }).project({ tipo: 1, zona: 1, geo: 1, afectados: 1 }).toArray(),
      this.col('usuarios')
        .aggregate([
          { $match: { estado: 'activo' } },
          { $lookup: { from: 'roles', localField: 'rolId', foreignField: '_id', as: 'r' } },
          { $addFields: { rol: { $arrayElemAt: ['$r.nombre', 0] } } },
          { $match: { rol: { $in: ['administrador', 'coordinador', 'voluntario'] } } },
          { $project: { rol: 1, geo: 1 } },
        ])
        .toArray(),
    ]);

    const vacio = () => ({ organizaciones: 0, donantes: 0, acopio: 0, emergencias: 0, equipo: 0, personasAtendidas: 0 });
    const departamentos: Record<string, ReturnType<typeof vacio>> = Object.fromEntries(DEPARTAMENTOS_BO.map((d) => [d, vacio()]));
    const puntos: { capa: string; tipo: string; nombre: string; departamento: string | null; lat: number; lng: number; detalle?: string }[] = [];
    let sinUbicar = 0;
    const contar = (dep: string | null, clave: keyof ReturnType<typeof vacio>, n = 1) => {
      if (dep) departamentos[dep][clave] += n;
      else sinUbicar += 1;
    };

    for (const o of organizaciones) {
      const dep = depDe(o.geo, o.zona);
      contar(dep, 'organizaciones');
      if (dep) departamentos[dep].personasAtendidas += o.personasAtendidas ?? 0;
      if (conPunto(o.geo))
        puntos.push({ capa: 'organizacion', tipo: o.tipo, nombre: o.nombre, departamento: dep, lat: o.geo.lat, lng: o.geo.lng, detalle: `${o.personasAtendidas ?? 0} personas atendidas` });
    }
    for (const d of donantes) {
      const dep = depDe(d.geo, d.direccion);
      contar(dep, 'donantes');
      if (d.tipo !== 'persona' && conPunto(d.geo))
        puntos.push({ capa: 'donante', tipo: d.tipo, nombre: d.nombre, departamento: dep, lat: d.geo.lat, lng: d.geo.lng });
    }
    for (const u of ubicaciones) {
      const dep = depDe(u.geo, u.zona, u.nombre);
      contar(dep, 'acopio');
      if (conPunto(u.geo)) puntos.push({ capa: 'acopio', tipo: u.tipo, nombre: u.nombre, departamento: dep, lat: u.geo.lat, lng: u.geo.lng });
    }
    for (const e of emergencias) {
      const dep = depDe(e.geo, e.zona);
      contar(dep, 'emergencias');
      if (conPunto(e.geo))
        puntos.push({ capa: 'emergencia', tipo: e.tipo, nombre: `${e.tipo} · ${e.zona}`, departamento: dep, lat: e.geo.lat, lng: e.geo.lng, detalle: `${e.afectados ?? 0} afectados` });
    }
    for (const u of equipo) contar(depDe(u.geo), 'equipo');

    return { departamentos, puntos, sinUbicar };
  }

  /** Datos para los gráficos de frecuencia, distribución, red y composición del tablero */
  async panorama() {
    const hace = (dias: number) => new Date(Date.now() - dias * 86400000);
    const [frecDonaciones, frecEntregas, pesos, tiposOrg, donantes, beneficiarios] = await Promise.all([
      this.col('donaciones')
        .aggregate([
          { $match: { activo: true, estado: 'recibida', fecha: { $gte: hace(90) } } },
          { $group: { _id: { $dayOfWeek: { date: '$fecha', timezone: 'America/La_Paz' } }, n: { $sum: 1 } } },
        ])
        .toArray(),
      this.col('entregas')
        .aggregate([
          { $match: { activo: true, fecha: { $gte: hace(90) } } },
          { $group: { _id: { $dayOfWeek: { date: '$fecha', timezone: 'America/La_Paz' } }, n: { $sum: 1 } } },
        ])
        .toArray(),
      this.col('donaciones')
        .find({ activo: true, estado: 'recibida', fecha: { $gte: hace(365) }, pesoKg: { $gt: 0 } })
        .project({ _id: 0, pesoKg: 1 })
        .limit(5000)
        .toArray(),
      this.col('organizaciones')
        .aggregate([
          { $match: { estado: 'verificada' } },
          { $group: { _id: '$tipo', organizaciones: { $sum: 1 }, personas: { $sum: '$personasAtendidas' } } },
        ])
        .toArray(),
      this.donacionesPorDonante({ desde: hoyMenos(90) }),
      this.entregasPorBeneficiario({ desde: hoyMenos(90) }),
    ]);
    // $dayOfWeek: 1 = domingo … 7 = sábado. Lo pasamos a lunes = 0 … domingo = 6.
    const porDia = (filas: { _id: number; n: number }[]) => {
      const dias = Array(7).fill(0);
      for (const f of filas) dias[(f._id + 5) % 7] = f.n;
      return dias;
    };
    return {
      frecuencia: { donaciones: porDia(frecDonaciones as never), entregas: porDia(frecEntregas as never) },
      pesosKg: pesos.map((p) => r2(p.pesoKg)),
      composicion: tiposOrg.map((t) => ({ tipo: t._id as string, organizaciones: t.organizaciones as number, personas: t.personas as number })),
      red: {
        donantes: (donantes.filas as Record<string, any>[])
          .filter((f) => f.kg > 0)
          .sort((a, b) => b.kg - a.kg)
          .slice(0, 6)
          .map((f) => ({ nombre: f.tipo === 'persona' ? 'Donante particular' : String(f.donante), kg: f.kg })),
        beneficiarios: (beneficiarios.filas as Record<string, any>[])
          .filter((f) => f.personas > 0)
          .slice(0, 6)
          .map((f) => ({ nombre: String(f.beneficiario), personas: f.personas as number })),
      },
    };
  }

  async inventario() {
    const hoy = inicioDeHoy();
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
        v = c.fechaHora ? fechaHoraLocal(String(v)) : diaLocal(String(v));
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

  /** Kilos y CO2 de lo entregado y de las mermas, agrupados por la clave que se pase (mes, total…). */
  private async kilosDe(tipo: 'entregas' | 'merma', match: object, grupo: unknown = null) {
    const etapas =
      tipo === 'entregas'
        ? [{ $match: { activo: true, ...match } }, { $unwind: '$items' }, ...etapasKilos('items.cantidad', 'items.productoId')]
        : [
            { $match: { tipo: 'merma', ...match } },
            { $lookup: { from: 'lotes', localField: 'loteId', foreignField: '_id', as: '_l' } },
            { $set: { _productoId: { $arrayElemAt: ['$_l.productoId', 0] } } },
            ...etapasKilos('cantidad', '_productoId'),
          ];
    return this.col(tipo === 'entregas' ? 'entregas' : 'movimientos')
      .aggregate([...etapas, { $group: { _id: grupo, kg: { $sum: '$kg' }, co2: { $sum: '$co2' }, sinPeso: { $sum: { $cond: [{ $gt: ['$kg', 0] }, 0, 1] } } } }])
      .toArray();
  }

  /** Totales para el tablero y la página pública: kg entregados, kg perdidos y CO2 evitado. */
  async kilosTotales() {
    const [[ent], [mer]] = await Promise.all([this.kilosDe('entregas', {}), this.kilosDe('merma', {})]);
    const productosSinPeso = await this.col('productos').countDocuments({
      activo: true,
      unidad: { $in: ['unidad', 'paquete'] },
      $or: [{ pesoKg: { $exists: false } }, { pesoKg: null }, { pesoKg: { $lte: 0 } }],
    });
    return {
      kgEntregados: r2(ent?.kg ?? 0),
      kgMerma: r2(mer?.kg ?? 0),
      co2EvitadoKg: Math.round(ent?.co2 ?? 0),
      productosSinPeso,
    };
  }

  /**
   * Aprovechamiento por mes: kg recibidos (donaciones y compras), entregados y perdidos, porcentaje
   * aprovechado y CO2 evitado. Es el indicador de volumen de la GFN y de los KPIs de FEBA.
   */
  async aprovechamiento(r: Rango) {
    const rango = rangoDias(r);
    const mes = diaDe('$fecha', '%Y-%m');
    const [recibido, comprado, entregado, perdido] = await Promise.all([
      this.col('donaciones')
        .aggregate([{ $match: { activo: true, estado: 'recibida', ...filtroDias(rango) } }, { $group: { _id: mes, kg: { $sum: '$pesoKg' } } }])
        .toArray(),
      this.col('lotes')
        .aggregate([
          { $match: { 'origen.tipo': 'compra' } },
          { $set: { fecha: '$createdAt' } },
          { $match: filtroDias(rango) },
          ...etapasKilos('cantidad', 'productoId'),
          { $group: { _id: mes, kg: { $sum: '$kg' } } },
        ])
        .toArray(),
      this.kilosDe('entregas', filtroDias(rango), mes),
      this.kilosDe('merma', filtroDias(rango), mes),
    ]);
    const meses = [...new Set([...recibido, ...comprado, ...entregado, ...perdido].map((x) => x._id as string))].sort();
    const de = (lista: Record<string, any>[], m: string) => lista.find((x) => x._id === m);
    const filas = meses.map((m) => {
      const kgEntregados = r2(de(entregado, m)?.kg ?? 0);
      const kgMerma = r2(de(perdido, m)?.kg ?? 0);
      const salida = kgEntregados + kgMerma;
      return {
        mes: m,
        kgDonados: r2(de(recibido, m)?.kg ?? 0),
        kgComprados: r2(de(comprado, m)?.kg ?? 0),
        kgEntregados,
        kgMerma,
        aprovechamiento: salida > 0 ? Math.round((kgEntregados / salida) * 1000) / 10 : 0,
        co2EvitadoKg: Math.round(de(entregado, m)?.co2 ?? 0),
      };
    });
    const tot = (k: keyof (typeof filas)[number]) => r2(filas.reduce((s, f) => s + (f[k] as number), 0));
    const salidaTotal = tot('kgEntregados') + tot('kgMerma');
    return {
      titulo: 'Aprovechamiento de alimentos (kg y CO2 evitado)',
      columnas: [
        { clave: 'mes', titulo: 'Mes' },
        { clave: 'kgDonados', titulo: 'Kg donados', numero: true },
        { clave: 'kgComprados', titulo: 'Kg comprados', numero: true },
        { clave: 'kgEntregados', titulo: 'Kg entregados', numero: true },
        { clave: 'kgMerma', titulo: 'Kg perdidos (merma)', numero: true },
        { clave: 'aprovechamiento', titulo: '% aprovechado', numero: true },
        { clave: 'co2EvitadoKg', titulo: 'CO2 evitado (kg)', numero: true },
      ],
      filas,
      totales: {
        kgDonados: tot('kgDonados'),
        kgComprados: tot('kgComprados'),
        kgEntregados: tot('kgEntregados'),
        kgMerma: tot('kgMerma'),
        aprovechamiento: salidaTotal > 0 ? Math.round((tot('kgEntregados') / salidaTotal) * 1000) / 10 : 0,
        co2EvitadoKg: Math.round(tot('co2EvitadoKg')),
      },
      nota: 'Kg entregados y perdidos se calculan con el peso por unidad de cada producto. CO2 evitado: 2,5 kg CO2e por kg rescatado salvo otro factor en la categoría (FAO, Food wastage footprint, 2013).',
    };
  }

  /** Personas atendidas según los informes mensuales de cada organización (no cuenta dos veces a la misma gente). */
  async beneficiarios(r: Rango) {
    const rango = rangoDias(r);
    const match: Record<string, unknown> = {};
    if (rango?.desde || rango?.hasta) {
      match.mes = { ...(rango.desde ? { $gte: rango.desde.slice(0, 7) } : {}), ...(rango.hasta ? { $lte: rango.hasta.slice(0, 7) } : {}) };
    }
    const filas = await this.col('reportes_mensuales')
      .aggregate([
        { $match: match },
        { $lookup: { from: 'organizaciones', localField: 'organizacionId', foreignField: '_id', as: 'o' } },
        { $sort: { mes: 1 } },
        {
          $group: {
            _id: '$organizacionId',
            organizacion: { $first: { $arrayElemAt: ['$o.nombre', 0] } },
            tipo: { $first: { $arrayElemAt: ['$o.tipo', 0] } },
            meses: { $sum: 1 },
            personasUltimoMes: { $last: '$personas' },
            promedioPersonas: { $avg: '$personas' },
            raciones: { $sum: '$raciones' },
            ninos: { $last: '$ninos' },
            adolescentes: { $last: '$adolescentes' },
            adultosMayores: { $last: '$adultosMayores' },
            mujeres: { $last: '$mujeres' },
            conDiscapacidad: { $last: '$conDiscapacidad' },
            ultimoMes: { $last: '$mes' },
          },
        },
        { $project: { _id: 0 } },
        { $sort: { personasUltimoMes: -1 } },
      ])
      .toArray();
    const sum = (k: string) => filas.reduce((s, f) => s + Number(f[k] ?? 0), 0);
    return {
      titulo: 'Personas atendidas por organización (informes mensuales)',
      columnas: [
        { clave: 'organizacion', titulo: 'Organización' },
        { clave: 'tipo', titulo: 'Tipo' },
        { clave: 'ultimoMes', titulo: 'Último mes informado' },
        { clave: 'personasUltimoMes', titulo: 'Personas (último mes)', numero: true },
        { clave: 'promedioPersonas', titulo: 'Promedio por mes', numero: true },
        { clave: 'raciones', titulo: 'Raciones', numero: true },
        { clave: 'ninos', titulo: 'Niñas y niños', numero: true },
        { clave: 'adolescentes', titulo: 'Adolescentes', numero: true },
        { clave: 'adultosMayores', titulo: 'Adultos mayores', numero: true },
        { clave: 'mujeres', titulo: 'Mujeres', numero: true },
        { clave: 'conDiscapacidad', titulo: 'Con discapacidad', numero: true },
        { clave: 'meses', titulo: 'Meses informados', numero: true },
      ],
      filas: filas.map((f) => ({ ...f, promedioPersonas: Math.round(f.promedioPersonas ?? 0) })),
      totales: {
        personasUltimoMes: sum('personasUltimoMes'),
        raciones: sum('raciones'),
        ninos: sum('ninos'),
        adolescentes: sum('adolescentes'),
        adultosMayores: sum('adultosMayores'),
        mujeres: sum('mujeres'),
        conDiscapacidad: sum('conDiscapacidad'),
      },
    };
  }

  /** Personas atendidas: la suma del último informe mensual de cada organización verificada. */
  async personasAtendidas() {
    const [r] = await this.col('reportes_mensuales')
      .aggregate([
        { $sort: { mes: -1 } },
        { $group: { _id: '$organizacionId', personas: { $first: '$personas' } } },
        { $group: { _id: null, personas: { $sum: '$personas' }, organizaciones: { $sum: 1 } } },
      ])
      .toArray();
    return { personas: r?.personas ?? 0, organizacionesQueInforman: r?.organizaciones ?? 0 };
  }

  /** Alertas de control: monitoreo de organizaciones, cadena de frío, retiros, informes y datos faltantes. */
  async alertasControl() {
    const hoy = inicioDeHoy();
    const en30 = new Date(hoy.getTime() + 30 * 86400000);
    const mesPasado = hoyMenos(Number(hoyLocal().slice(8, 10))).slice(0, 7);
    const [visitasVencidas, documentos, capacitacion, retiros, retenidos, preferente, sinPeso] = await Promise.all([
      this.col('organizaciones').countDocuments({ estado: 'verificada', proximaVisita: { $lt: hoy } }),
      this.col('organizaciones').countDocuments({ estado: { $ne: 'inactiva' }, documentoVence: { $lte: en30 } }),
      this.col('organizaciones').countDocuments({ estado: { $ne: 'inactiva' }, capacitadoVence: { $lte: en30 } }),
      this.col('retiros').countDocuments({ estado: 'abierto' }),
      this.col('lotes').countDocuments({ activo: true, retenido: true, disponible: { $gt: 0 } }),
      this.col('lotes').countDocuments({ activo: true, retenido: { $ne: true }, disponible: { $gt: 0 }, tipoFecha: 'consumo_preferente', vencimiento: { $lt: hoy } }),
      this.col('productos').countDocuments({ activo: true, unidad: { $in: ['unidad', 'paquete'] }, $or: [{ pesoKg: { $exists: false } }, { pesoKg: null }] }),
    ]);
    const sinVisita = await this.col('organizaciones').countDocuments({ estado: 'verificada', ultimaVisita: { $exists: false } });
    const verificadas = await this.col('organizaciones').find({ estado: 'verificada' }).project({ _id: 1 }).toArray();
    const informaron = await this.col('reportes_mensuales').distinct('organizacionId', { mes: mesPasado });
    const faltanInformes = Number(hoyLocal().slice(8, 10)) >= 5 ? verificadas.filter((o) => !informaron.some((i) => String(i) === String(o._id))).length : 0;
    const frias = await this.col('ubicaciones').find({ activo: true, conservacion: { $in: Object.keys(RANGOS_FRIO) } }).toArray();
    const sinMedir: string[] = [];
    let fueraDeRango = 0;
    for (const u of frias) {
      const ultimo = await this.col('temperaturas').findOne({ ubicacionId: u._id }, { sort: { fecha: -1 } });
      if (!ultimo || ultimo.fecha < hoy) sinMedir.push(u.nombre);
      if (ultimo?.fueraDeRango && ultimo.fecha >= new Date(Date.now() - 86400000)) fueraDeRango++;
    }
    return [
      retiros && { nivel: 'peligro', texto: `${retiros} retiro(s) de producto abiertos: avisa a las organizaciones y ciérralos`, enlace: '/retiros' },
      retenidos && { nivel: 'peligro', texto: `${retenidos} lote(s) retenidos por un retiro: no se pueden entregar`, enlace: '/retiros' },
      fueraDeRango && { nivel: 'peligro', texto: `${fueraDeRango} cámara(s) con temperatura fuera de rango en las últimas 24 h`, enlace: '/temperaturas' },
      sinMedir.length && { nivel: 'atencion', texto: `Falta registrar la temperatura de hoy: ${sinMedir.join(', ')}`, enlace: '/temperaturas' },
      visitasVencidas && { nivel: 'atencion', texto: `${visitasVencidas} organización(es) con la visita de monitoreo vencida`, enlace: '/visitas' },
      sinVisita && { nivel: 'info', texto: `${sinVisita} organización(es) verificadas sin ninguna visita registrada`, enlace: '/visitas' },
      documentos && { nivel: 'atencion', texto: `${documentos} organización(es) con la personería o el acuerdo vencido o por vencer en 30 días`, enlace: '/organizaciones' },
      capacitacion && { nivel: 'atencion', texto: `${capacitacion} organización(es) con la capacitación en inocuidad vencida o por vencer`, enlace: '/organizaciones' },
      faltanInformes && { nivel: 'info', texto: `${faltanInformes} organización(es) no enviaron su informe de ${mesPasado}`, enlace: '/informes' },
      preferente && { nivel: 'info', texto: `${preferente} lote(s) pasaron su fecha de consumo preferente: revisa el envase antes de entregarlos`, enlace: '/lotes' },
      sinPeso && { nivel: 'atencion', texto: `${sinPeso} producto(s) por unidad o paquete sin peso: los kg entregados quedan incompletos`, enlace: '/productos' },
    ].filter(Boolean);
  }
}

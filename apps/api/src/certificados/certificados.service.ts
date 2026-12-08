import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { randomBytes } from 'crypto';
import { Connection, Types } from 'mongoose';

const r2 = (n: number) => Math.round(n * 100) / 100;
/* Sin letras que se confunden (0/O, 1/I/L) para que el código se pueda dictar o copiar a mano */
const ALFABETO = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const nuevoCodigo = () => {
  const b = randomBytes(12);
  const c = Array.from(b, (x) => ALFABETO[x % ALFABETO.length]).join('');
  return `BAB-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}`;
};

export interface DatosCertificado {
  kg: number;
  donaciones: number;
  aportes: number;
  entregas: number;
  organizaciones: number;
  personas: number;
  registros: number;
}

/**
 * Certificados de reconocimiento para quienes ayudan (donantes y voluntarios).
 * Cada certificado guarda una foto de las cifras del día en que se emitió y un código único
 * que cualquiera puede verificar en la página pública. Los montos en bolivianos nunca se publican.
 */
@Injectable()
export class CertificadosService {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  private col(n: string) {
    return this.connection.collection(n);
  }

  private async cuenta(usuarioId: string) {
    const [u] = await this.col('usuarios')
      .aggregate([
        { $match: { _id: new Types.ObjectId(usuarioId) } },
        { $lookup: { from: 'roles', localField: 'rolId', foreignField: '_id', as: 'r' } },
        { $project: { nombre: 1, email: 1, reconocimientoPublico: 1, createdAt: 1, rol: { $arrayElemAt: ['$r.nombre', 0] } } },
      ])
      .toArray();
    if (!u) throw new NotFoundException('Cuenta no encontrada');
    return u as { _id: Types.ObjectId; nombre: string; email: string; rol: string; reconocimientoPublico?: boolean; createdAt?: Date };
  }

  /** Lo que hizo un donante: kg recibidos, donaciones, a cuántas entregas y organizaciones llegó */
  private async cifrasDonante(donanteId: Types.ObjectId) {
    const donaciones = await this.col('donaciones').find({ donanteId, activo: true, estado: 'recibida' }).project({ pesoKg: 1, fecha: 1 }).toArray();
    const aportes = await this.col('aportes').countDocuments({ donanteId, activo: true });
    const lotes = await this.col('lotes')
      .find({ 'origen.tipo': 'donacion', 'origen.id': { $in: donaciones.map((d) => d._id) } })
      .project({ _id: 1 })
      .toArray();
    const ids = lotes.map((l) => l._id);
    const [e] = ids.length
      ? await this.col('entregas')
          .aggregate([
            { $match: { activo: true, 'items.loteId': { $in: ids } } },
            { $lookup: { from: 'solicitudes', localField: 'solicitudId', foreignField: '_id', as: 's' } },
            { $group: { _id: null, entregas: { $sum: 1 }, organizaciones: { $addToSet: { $arrayElemAt: ['$s.organizacionId', 0] } } } },
          ])
          .toArray()
      : [];
    const fechas = donaciones.map((d) => new Date(d.fecha).getTime()).filter((n) => !Number.isNaN(n));
    const datos: DatosCertificado = {
      kg: r2(donaciones.reduce((s, d) => s + (d.pesoKg ?? 0), 0)),
      donaciones: donaciones.length,
      aportes,
      entregas: e?.entregas ?? 0,
      organizaciones: (e?.organizaciones ?? []).filter(Boolean).length,
      personas: 0,
      registros: 0,
    };
    return { datos, desde: fechas.length ? new Date(Math.min(...fechas)) : null };
  }

  /** Lo que hizo un voluntario: entregas a su cargo, personas alcanzadas y registros en el sistema */
  private async cifrasVoluntario(usuarioId: Types.ObjectId) {
    const [e] = await this.col('entregas')
      .aggregate([
        { $match: { activo: true, responsableId: usuarioId } },
        { $lookup: { from: 'solicitudes', localField: 'solicitudId', foreignField: '_id', as: 's' } },
        {
          $group: {
            _id: null,
            entregas: { $sum: 1 },
            personas: { $sum: '$personas' },
            organizaciones: { $addToSet: { $arrayElemAt: ['$s.organizacionId', 0] } },
            desde: { $min: '$fecha' },
          },
        },
      ])
      .toArray();
    const registros = await this.col('bitacora').countDocuments({ usuarioId, accion: { $in: ['crear', 'editar'] } });
    const [primero] = await this.col('bitacora').find({ usuarioId, accion: { $in: ['crear', 'editar'] } }).sort({ fecha: 1 }).limit(1).toArray();
    const datos: DatosCertificado = {
      kg: 0,
      donaciones: 0,
      aportes: 0,
      entregas: e?.entregas ?? 0,
      organizaciones: (e?.organizaciones ?? []).filter(Boolean).length,
      personas: e?.personas ?? 0,
      registros,
    };
    const fechas = [e?.desde, primero?.fecha].filter(Boolean).map((f) => new Date(f).getTime());
    return { datos, desde: fechas.length ? new Date(Math.min(...fechas)) : null };
  }

  private async perfil(usuarioId: string) {
    const u = await this.cuenta(usuarioId);
    if (u.rol === 'donante') {
      const d = await this.col('donantes').findOne({ usuarioId: u._id });
      if (!d) throw new ForbiddenException('Tu cuenta todavía no está vinculada a un donante. Pide al Banco que la vincule.');
      const { datos, desde } = await this.cifrasDonante(d._id);
      return { u, tipo: 'donante' as const, nombre: d.nombre as string, categoria: d.tipo as string, donanteId: d._id, datos, desde };
    }
    if (u.rol === 'voluntario' || u.rol === 'coordinador') {
      const { datos, desde } = await this.cifrasVoluntario(u._id);
      return { u, tipo: 'voluntario' as const, nombre: u.nombre, categoria: u.rol, donanteId: undefined, datos, desde };
    }
    throw new ForbiddenException('Los certificados de reconocimiento son para donantes y voluntarios');
  }

  /** Lo que diría el certificado hoy, sin emitirlo */
  async vistaPrevia(usuarioId: string) {
    const p = await this.perfil(usuarioId);
    const ayudo = p.tipo === 'donante' ? p.datos.donaciones + p.datos.aportes > 0 : p.datos.entregas + p.datos.registros > 0;
    const ultimo = await this.col('certificados').find({ usuarioId: p.u._id }).sort({ emitido: -1 }).limit(1).next();
    return { tipo: p.tipo, nombre: p.nombre, datos: p.datos, desde: p.desde, puedeEmitir: ayudo, reconocimientoPublico: Boolean(p.u.reconocimientoPublico), ultimo };
  }

  /** Emite el certificado (uno por día: si ya hay uno de hoy, devuelve ese mismo) */
  async emitir(usuarioId: string) {
    const p = await this.perfil(usuarioId);
    const ayudo = p.tipo === 'donante' ? p.datos.donaciones + p.datos.aportes > 0 : p.datos.entregas + p.datos.registros > 0;
    if (!ayudo) {
      throw new BadRequestException(
        p.tipo === 'donante'
          ? 'Todavía no hay donaciones recibidas a tu nombre. El certificado se habilita cuando el Banco recibe tu primera donación.'
          : 'Todavía no hay entregas ni registros a tu nombre. El certificado se habilita con tu primera tarea en el sistema.',
      );
    }
    const hoy = new Date();
    hoy.setUTCHours(4, 0, 0, 0); // medianoche de Bolivia (UTC-4)
    if (hoy.getTime() > Date.now()) hoy.setUTCDate(hoy.getUTCDate() - 1);
    const existente = await this.col('certificados').findOne({ usuarioId: p.u._id, emitido: { $gte: hoy } });
    if (existente) return existente;
    const doc = {
      codigo: nuevoCodigo(),
      tipo: p.tipo,
      categoria: p.categoria,
      usuarioId: p.u._id,
      donanteId: p.donanteId,
      nombre: p.nombre,
      desde: p.desde,
      datos: p.datos,
      emitido: new Date(),
    };
    await this.col('certificados').insertOne(doc);
    return doc;
  }

  async misCertificados(usuarioId: string) {
    return this.col('certificados').find({ usuarioId: new Types.ObjectId(usuarioId) }).sort({ emitido: -1 }).limit(50).toArray();
  }

  /** Verificación pública: solo lo que el certificado ya dice, sin email ni montos */
  async verificar(codigo: string) {
    const limpio = String(codigo ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (limpio.length !== 15) return { valido: false };
    const formateado = `${limpio.slice(0, 3)}-${limpio.slice(3, 7)}-${limpio.slice(7, 11)}-${limpio.slice(11, 15)}`;
    const c = await this.col('certificados').findOne({ codigo: formateado });
    if (!c) return { valido: false };
    return {
      valido: true,
      codigo: c.codigo,
      tipo: c.tipo,
      categoria: c.categoria,
      nombre: c.nombre,
      desde: c.desde,
      emitido: c.emitido,
      datos: { ...c.datos, aportes: undefined },
    };
  }

  /** Consentimiento para aparecer en la página pública de quienes ayudan (se puede quitar cuando quieran) */
  async cambiarReconocimiento(usuarioId: string, publico: boolean) {
    await this.perfil(usuarioId);
    await this.col('usuarios').updateOne(
      { _id: new Types.ObjectId(usuarioId) },
      { $set: { reconocimientoPublico: publico, fechaReconocimiento: new Date() } },
    );
    await this.col('bitacora').insertOne({ usuarioId: new Types.ObjectId(usuarioId), accion: 'editar', tabla: 'usuarios', registroId: new Types.ObjectId(usuarioId), fecha: new Date() });
    return { reconocimientoPublico: publico };
  }

  /** Página pública: solo quienes dieron su consentimiento, con sus cifras de hoy */
  async reconocimientos() {
    const cuentas = await this.col('usuarios')
      .aggregate([
        { $match: { reconocimientoPublico: true, estado: 'activo' } },
        { $lookup: { from: 'roles', localField: 'rolId', foreignField: '_id', as: 'r' } },
        { $project: { nombre: 1, rol: { $arrayElemAt: ['$r.nombre', 0] } } },
      ])
      .toArray();
    const lista: { tipo: string; categoria: string; nombre: string; desde: Date | null; datos: Omit<DatosCertificado, 'aportes'> & { aportes?: number } }[] = [];
    for (const u of cuentas) {
      if (u.rol === 'donante') {
        const d = await this.col('donantes').findOne({ usuarioId: u._id, activo: true });
        if (!d) continue;
        const { datos, desde } = await this.cifrasDonante(d._id);
        if (datos.donaciones + datos.aportes === 0) continue;
        lista.push({ tipo: 'donante', categoria: d.tipo, nombre: d.nombre, desde, datos: { ...datos, aportes: undefined } });
      } else if (u.rol === 'voluntario' || u.rol === 'coordinador') {
        const { datos, desde } = await this.cifrasVoluntario(u._id);
        if (datos.entregas + datos.registros === 0) continue;
        lista.push({ tipo: 'voluntario', categoria: u.rol, nombre: u.nombre, desde, datos });
      }
    }
    lista.sort((a, b) => b.datos.kg - a.datos.kg || b.datos.entregas - a.datos.entregas || a.nombre.localeCompare(b.nombre));
    const certificados = await this.col('certificados').countDocuments();
    return { data: lista, certificados, actualizado: new Date().toISOString() };
  }

  /** Para el administrador: todos los certificados emitidos */
  async listar(q: { q?: string; tipo?: string; page?: number; limit?: number }) {
    const filtro: Record<string, unknown> = {};
    if (q.tipo) filtro.tipo = q.tipo;
    if (q.q?.trim()) {
      const re = new RegExp(q.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filtro.$or = [{ nombre: re }, { codigo: re }];
    }
    const limit = Math.min(Math.max(Number(q.limit) || 15, 1), 100);
    const page = Math.max(Number(q.page) || 1, 1);
    const [data, total] = await Promise.all([
      this.col('certificados').find(filtro).sort({ emitido: -1 }).skip((page - 1) * limit).limit(limit).toArray(),
      this.col('certificados').countDocuments(filtro),
    ]);
    return { data, total, page, limit };
  }
}

import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, FilterQuery, Model, Types } from 'mongoose';
import { BitacoraService } from '../bitacora/bitacora.service';
import { UsuarioToken } from '../common/auth/roles';
import { inicioDeHoy } from '../common/fechas';
import { escaparRegex } from '../common/crud/base-crud.service';
import { Conversacion, TEMAS_MENSAJE, TemaMensaje } from './schemas/conversacion.schema';
import { CrearConversacionDto } from './dto/mensajes.dto';
import { AvisosService } from '../avisos/avisos.service';

/** Quienes responden en nombre del Banco */
export const esBanco = (u: UsuarioToken) => u.rol === 'administrador' || u.rol === 'coordinador';

type Nivel = 'peligro' | 'atencion' | 'info' | 'ok';
export interface Aviso {
  /** Identifica el aviso: si cambia, el panel lo trata como nuevo y suena */
  clave: string;
  nivel: Nivel;
  texto: string;
  detalle?: string;
  enlace: string;
  fecha?: Date | null;
  sinLeer?: boolean;
}
export interface GrupoAvisos {
  tema: string;
  titulo: string;
  items: Aviso[];
}

const TITULO_TEMA: Record<TemaMensaje, string> = {
  reclamo: 'Reclamos',
  urgente: 'Solicitudes urgentes',
  duda: 'Tengo una duda',
  sugerencia: 'Sugerencias',
  otro: 'Otros mensajes',
};

const ESTADO_SOLICITUD: Record<string, string> = {
  aprobada: 'fue aprobada',
  parcial: 'se entregó en parte',
  entregada: 'fue entregada',
  rechazada: 'fue rechazada',
  cancelada: 'fue cancelada',
};

const MAX_ITEMS = 10;
const DIA = 86400000;

@Injectable()
export class MensajesService {
  constructor(
    @InjectModel(Conversacion.name) private readonly model: Model<Conversacion>,
    @InjectConnection() private readonly connection: Connection,
    private readonly bitacora: BitacoraService,
    private readonly avisosGuardados: AvisosService,
  ) {}

  private col(n: string) {
    return this.connection.collection(n);
  }

  private filtroDe(u: UsuarioToken): FilterQuery<Conversacion> {
    return esBanco(u) ? {} : { personaId: new Types.ObjectId(u.sub) };
  }

  /** Organización o donante al que está vinculada la cuenta (para que el Banco sepa quién escribe) */
  private async entidadDe(usuarioId: Types.ObjectId, rol: string) {
    const coleccion = rol === 'organizacion' ? 'organizaciones' : rol === 'donante' ? 'donantes' : null;
    if (!coleccion) return undefined;
    const e = await this.col(coleccion).findOne({ usuarioId }, { projection: { nombre: 1 } });
    return (e?.nombre as string | undefined) ?? undefined;
  }

  async listar(u: UsuarioToken, q: { tema?: string; estado?: string; page?: number; limit?: number }) {
    const filtro = this.filtroDe(u);
    if (q.tema && (TEMAS_MENSAJE as readonly string[]).includes(q.tema)) filtro.tema = q.tema as TemaMensaje;
    if (q.estado === 'abierta' || q.estado === 'cerrada') filtro.estado = q.estado;
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 30));
    const [data, total] = await Promise.all([
      this.model
        .find(filtro)
        .select({ mensajes: { $slice: -1 } })
        .sort({ ultimoMensaje: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.model.countDocuments(filtro),
    ]);
    const banco = esBanco(u);
    return {
      data: data.map((c) => ({ ...c, sinLeer: banco ? !c.leidoBanco : !c.leidoPersona })),
      total,
      page,
      limit,
    };
  }

  /** Personas a las que el Banco puede escribir primero */
  async contactos(buscar?: string) {
    const filtro: Record<string, unknown> = { estado: 'activo' };
    if (buscar) filtro.nombre = new RegExp(escaparRegex(buscar), 'i');
    return this.col('usuarios')
      .aggregate([
        { $match: filtro },
        { $lookup: { from: 'roles', localField: 'rolId', foreignField: '_id', as: 'r' } },
        { $addFields: { rol: { $arrayElemAt: ['$r.nombre', 0] } } },
        { $match: { rol: { $in: ['organizacion', 'donante', 'voluntario'] } } },
        { $project: { nombre: 1, rol: 1, foto: 1 } },
        { $sort: { nombre: 1 } },
        { $limit: 100 },
      ])
      .toArray();
  }

  async ver(id: string, u: UsuarioToken) {
    const c = await this.model.findOne({ _id: new Types.ObjectId(id), ...this.filtroDe(u) });
    if (!c) throw new NotFoundException('No existe esa conversación');
    const campo = esBanco(u) ? 'leidoBanco' : 'leidoPersona';
    if (!c[campo]) {
      c[campo] = true;
      await c.save();
    }
    return c.toObject();
  }

  async crear(dto: CrearConversacionDto, u: UsuarioToken) {
    const banco = esBanco(u);
    let persona = { _id: new Types.ObjectId(u.sub), nombre: u.nombre, rol: u.rol as string };
    if (banco) {
      if (!dto.personaId) throw new BadRequestException('Elige a quién le escribes');
      const [p] = await this.col('usuarios')
        .aggregate([
          { $match: { _id: new Types.ObjectId(dto.personaId), estado: 'activo' } },
          { $lookup: { from: 'roles', localField: 'rolId', foreignField: '_id', as: 'r' } },
          { $project: { nombre: 1, rol: { $arrayElemAt: ['$r.nombre', 0] } } },
        ])
        .toArray();
      if (!p || !['organizacion', 'donante', 'voluntario'].includes(p.rol)) {
        throw new BadRequestException('Solo se puede escribir a organizaciones, donantes o voluntarios activos');
      }
      persona = { _id: p._id, nombre: p.nombre, rol: p.rol };
    }
    const ahora = new Date();
    const c = await this.model.create({
      tema: dto.tema,
      asunto: dto.asunto.trim(),
      personaId: persona._id,
      personaNombre: persona.nombre,
      personaRol: persona.rol,
      entidad: await this.entidadDe(persona._id, persona.rol),
      mensajes: [{ autorId: new Types.ObjectId(u.sub), nombre: u.nombre, deBanco: banco, texto: dto.texto.trim(), fecha: ahora }],
      ultimoMensaje: ahora,
      leidoBanco: banco,
      leidoPersona: !banco,
    });
    await this.bitacora.registrar(u.sub, 'crear', 'conversaciones', c._id);
    return c.toObject();
  }

  async responder(id: string, texto: string, u: UsuarioToken) {
    const c = await this.model.findOne({ _id: new Types.ObjectId(id), ...this.filtroDe(u) });
    if (!c) throw new NotFoundException('No existe esa conversación');
    if (c.estado === 'cerrada') throw new BadRequestException('La conversación está cerrada. Abre una nueva si necesitas algo más.');
    const banco = esBanco(u);
    const ahora = new Date();
    c.mensajes.push({ autorId: new Types.ObjectId(u.sub), nombre: u.nombre, deBanco: banco, texto: texto.trim(), fecha: ahora });
    c.ultimoMensaje = ahora;
    c.leidoBanco = banco;
    c.leidoPersona = !banco;
    await c.save();
    await this.bitacora.registrar(u.sub, 'editar', 'conversaciones', c._id);
    return c.toObject();
  }

  async cerrar(id: string, u: UsuarioToken) {
    const c = await this.model.findOne({ _id: new Types.ObjectId(id), ...this.filtroDe(u) });
    if (!c) throw new NotFoundException('No existe esa conversación');
    if (!esBanco(u) && String(c.personaId) !== u.sub) throw new ForbiddenException();
    c.estado = 'cerrada';
    c.leidoBanco = true;
    c.leidoPersona = true;
    await c.save();
    await this.bitacora.registrar(u.sub, 'editar', 'conversaciones', c._id);
    return c.toObject();
  }

  /**
   * Avisos del panel de la derecha, agrupados por tema. Cada rol recibe solo lo suyo:
   * el Banco ve vencimientos, urgencias, aprobaciones y mensajes de todos; la organización
   * y el donante ven lo que pasó con sus solicitudes, entregas, donaciones y mensajes.
   */
  async avisos(u: UsuarioToken): Promise<{ generado: Date; grupos: GrupoAvisos[] }> {
    const grupos = new Map<string, GrupoAvisos>();
    const agregar = (tema: string, titulo: string, items: Aviso[]) => {
      if (items.length === 0) return;
      const g = grupos.get(tema) ?? { tema, titulo, items: [] };
      g.items.push(...items);
      grupos.set(tema, g);
    };
    const hoy = inicioDeHoy();
    const hace = (dias: number) => new Date(Date.now() - dias * DIA);
    const banco = esBanco(u);
    const bodega = banco || u.rol === 'voluntario';
    const yo = new Types.ObjectId(u.sub);

    // Avisos guardados para esta cuenta (aprobaciones, entregas, recuperaciones, etc.) de los últimos 7 días
    const guardados = await this.avisosGuardados.mios(u.sub).catch(() => ({ data: [] as Record<string, any>[] }));
    agregar(
      'notificaciones',
      'Notificaciones',
      (guardados.data as Record<string, any>[])
        .filter((a) => !a.leido || new Date(a.createdAt).getTime() > Date.now() - 7 * DIA)
        .slice(0, MAX_ITEMS)
        .map((a) => ({
          clave: `aviso:${a._id}`,
          nivel: (a.tipo as Nivel) ?? 'info',
          texto: a.titulo,
          detalle: a.texto,
          enlace: a.enlace || '/avisos',
          fecha: a.createdAt,
          sinLeer: !a.leido,
        })),
    );

    // Mensajes abiertos, por tema
    const conversaciones = await this.model
      .find({ ...this.filtroDe(u), estado: 'abierta' })
      .select({ tema: 1, asunto: 1, personaNombre: 1, entidad: 1, ultimoMensaje: 1, leidoBanco: 1, leidoPersona: 1, mensajes: { $slice: -1 } })
      .sort({ ultimoMensaje: -1 })
      .limit(60)
      .lean();
    for (const tema of TEMAS_MENSAJE) {
      const items = conversaciones
        .filter((c) => c.tema === tema)
        .filter((c) => (banco ? true : !c.leidoPersona))
        .slice(0, MAX_ITEMS)
        .map((c): Aviso => {
          const ultimo = c.mensajes?.[c.mensajes.length - 1];
          const sinLeer = banco ? !c.leidoBanco : !c.leidoPersona;
          return {
            clave: `conv:${c._id}:${new Date(c.ultimoMensaje).getTime()}`,
            nivel: tema === 'reclamo' || tema === 'urgente' ? 'peligro' : 'info',
            texto: banco ? `${c.entidad ?? c.personaNombre}: ${c.asunto}` : `El Banco respondió: ${c.asunto}`,
            detalle: ultimo ? `${ultimo.nombre}: ${ultimo.texto.slice(0, 90)}` : undefined,
            enlace: `/mensajes?c=${c._id}`,
            fecha: c.ultimoMensaje,
            sinLeer,
          };
        });
      // En el Banco solo cuentan las que esperan respuesta; las leídas quedan en Mensajes.
      agregar(tema, TITULO_TEMA[tema], banco ? items.filter((i) => i.sinLeer) : items);
    }

    if (banco) {
      const urgentes = await this.col('solicitudes')
        .aggregate([
          { $match: { prioridad: { $in: ['urgente', 'alta'] }, estado: { $in: ['pendiente', 'aprobada', 'parcial'] } } },
          { $sort: { prioridad: -1, createdAt: -1 } },
          { $limit: MAX_ITEMS },
          { $lookup: { from: 'organizaciones', localField: 'organizacionId', foreignField: '_id', as: 'o' } },
          { $project: { prioridad: 1, estado: 1, createdAt: 1, fechaRequerida: 1, org: { $arrayElemAt: ['$o.nombre', 0] } } },
        ])
        .toArray();
      agregar(
        'urgente',
        TITULO_TEMA.urgente,
        urgentes.map((s) => ({
          clave: `sol-urg:${s._id}:${s.estado}`,
          nivel: s.prioridad === 'urgente' ? 'peligro' : 'atencion',
          texto: `${s.org ?? 'Emergencia'}: prioridad ${s.prioridad}, ${s.estado}`,
          detalle: s.fechaRequerida ? `La necesitan para el ${new Date(s.fechaRequerida).toLocaleDateString('es-BO', { timeZone: 'UTC' })}` : undefined,
          enlace: `/solicitudes/${s._id}`,
          fecha: s.createdAt,
        })),
      );

      const [pendientes, orgs, usuarios] = await Promise.all([
        this.col('solicitudes')
          .aggregate([
            { $match: { estado: 'pendiente', prioridad: { $nin: ['urgente', 'alta'] } } },
            { $sort: { createdAt: -1 } },
            { $limit: MAX_ITEMS },
            { $lookup: { from: 'organizaciones', localField: 'organizacionId', foreignField: '_id', as: 'o' } },
            { $project: { createdAt: 1, org: { $arrayElemAt: ['$o.nombre', 0] } } },
          ])
          .toArray(),
        this.col('organizaciones').find({ estado: 'pendiente' }).project({ nombre: 1, createdAt: 1 }).sort({ createdAt: -1 }).limit(MAX_ITEMS).toArray(),
        u.rol === 'administrador'
          ? this.col('usuarios').find({ estado: 'pendiente' }).project({ nombre: 1, createdAt: 1 }).sort({ createdAt: -1 }).limit(MAX_ITEMS).toArray()
          : Promise.resolve([]),
      ]);
      agregar('aprobaciones', 'Esperan aprobación', [
        ...pendientes.map((s): Aviso => ({ clave: `sol-pend:${s._id}`, nivel: 'info', texto: `Solicitud de ${s.org ?? 'una emergencia'}`, enlace: `/solicitudes/${s._id}`, fecha: s.createdAt })),
        ...orgs.map((o): Aviso => ({ clave: `org-pend:${o._id}`, nivel: 'info', texto: `Organización nueva: ${o.nombre}`, detalle: 'Revisa sus documentos y verifícala', enlace: '/organizaciones', fecha: o.createdAt })),
        ...usuarios.map((x): Aviso => ({ clave: `usr-pend:${x._id}`, nivel: 'info', texto: `Cuenta nueva: ${x.nombre}`, detalle: 'Actívala en Usuarios', enlace: '/usuarios', fecha: x.createdAt })),
      ]);

      const convenios = await this.col('convenios')
        .aggregate([
          { $match: { activo: true, estado: 'vigente', 'vigencia.hasta': { $gte: hoy, $lte: new Date(hoy.getTime() + 30 * DIA) } } },
          { $lookup: { from: 'donantes', localField: 'donanteId', foreignField: '_id', as: 'd' } },
          { $project: { 'vigencia.hasta': 1, donante: { $arrayElemAt: ['$d.nombre', 0] } } },
          { $limit: MAX_ITEMS },
        ])
        .toArray();
      agregar(
        'convenios',
        'Convenios por vencer',
        convenios.map((c) => ({
          clave: `conv-vence:${c._id}`,
          nivel: 'atencion',
          texto: `Convenio con ${c.donante ?? 'un donante'} vence el ${new Date(c.vigencia.hasta).toLocaleDateString('es-BO', { timeZone: 'UTC' })}`,
          detalle: 'Renuévalo para no perder las donaciones',
          enlace: '/convenios',
          fecha: c.vigencia.hasta,
        })),
      );
    }

    if (bodega) {
      const [vencidos, porVencer] = await Promise.all([
        this.col('lotes')
          .aggregate([
            { $match: { activo: true, disponible: { $gt: 0 }, vencimiento: { $lt: hoy } } },
            { $sort: { vencimiento: 1 } },
            { $limit: MAX_ITEMS },
            { $lookup: { from: 'productos', localField: 'productoId', foreignField: '_id', as: 'p' } },
            { $project: { codigo: 1, vencimiento: 1, disponible: 1, producto: { $arrayElemAt: ['$p.nombre', 0] } } },
          ])
          .toArray(),
        this.col('lotes')
          .aggregate([
            { $match: { activo: true, disponible: { $gt: 0 }, vencimiento: { $gte: hoy, $lte: new Date(hoy.getTime() + 7 * DIA) } } },
            { $sort: { vencimiento: 1 } },
            { $limit: MAX_ITEMS },
            { $lookup: { from: 'productos', localField: 'productoId', foreignField: '_id', as: 'p' } },
            { $project: { codigo: 1, vencimiento: 1, disponible: 1, producto: { $arrayElemAt: ['$p.nombre', 0] } } },
          ])
          .toArray(),
      ]);
      const dias = (d: Date) => Math.round((new Date(d).getTime() - hoy.getTime()) / DIA);
      agregar('vencimientos', 'Lotes por vencer', [
        ...vencidos.map((l): Aviso => ({
          clave: `lote-vencido:${l._id}`,
          nivel: 'peligro',
          texto: `${l.producto ?? 'Lote'} ${l.codigo} venció con ${l.disponible} disponibles`,
          detalle: 'Regístralo como merma',
          enlace: `/lotes/${l._id}`,
          fecha: l.vencimiento,
        })),
        ...porVencer.map((l): Aviso => ({
          clave: `lote-vence:${l._id}`,
          nivel: 'atencion',
          texto: `${l.producto ?? 'Lote'} ${l.codigo} vence ${dias(l.vencimiento) === 0 ? 'hoy' : `en ${dias(l.vencimiento)} día(s)`}`,
          detalle: `${l.disponible} disponibles: entrégalo primero`,
          enlace: `/lotes/${l._id}`,
          fecha: l.vencimiento,
        })),
      ]);

      const porRecibir = await this.col('donaciones')
        .aggregate([
          { $match: { activo: true, estado: { $in: ['anunciada', 'programada'] } } },
          { $sort: { fecha: 1 } },
          { $limit: MAX_ITEMS },
          { $lookup: { from: 'donantes', localField: 'donanteId', foreignField: '_id', as: 'd' } },
          { $project: { fecha: 1, estado: 1, donante: { $arrayElemAt: ['$d.nombre', 0] } } },
        ])
        .toArray();
      agregar(
        'donaciones',
        'Donaciones por recibir',
        porRecibir.map((d) => ({
          clave: `don-recibir:${d._id}:${d.estado}`,
          nivel: 'info',
          texto: `${d.donante ?? 'Un donante'} ${d.estado === 'anunciada' ? 'anunció una donación' : 'tiene una donación programada'}`,
          detalle: `Para el ${new Date(d.fecha).toLocaleDateString('es-BO', { timeZone: 'UTC' })}`,
          enlace: `/donaciones/${d._id}`,
          fecha: d.fecha,
        })),
      );

      if (u.rol === 'voluntario') {
        const aprobadas = await this.col('solicitudes')
          .aggregate([
            { $match: { estado: { $in: ['aprobada', 'parcial'] } } },
            { $sort: { prioridad: -1, updatedAt: -1 } },
            { $limit: MAX_ITEMS },
            { $lookup: { from: 'organizaciones', localField: 'organizacionId', foreignField: '_id', as: 'o' } },
            { $project: { prioridad: 1, estado: 1, updatedAt: 1, org: { $arrayElemAt: ['$o.nombre', 0] } } },
          ])
          .toArray();
        agregar(
          'preparar',
          'Solicitudes por preparar',
          aprobadas.map((s) => ({
            clave: `sol-prep:${s._id}:${s.estado}`,
            nivel: s.prioridad === 'urgente' || s.prioridad === 'alta' ? 'peligro' : 'info',
            texto: `Preparar pedido de ${s.org ?? 'una emergencia'} (prioridad ${s.prioridad})`,
            enlace: `/solicitudes/${s._id}`,
            fecha: s.updatedAt,
          })),
        );
      }
    }

    if (u.rol === 'organizacion') {
      const org = await this.col('organizaciones').findOne({ usuarioId: yo }, { projection: { _id: 1, estado: 1 } });
      if (org) {
        const solicitudes = await this.col('solicitudes')
          .find({ organizacionId: org._id, estado: { $ne: 'pendiente' }, updatedAt: { $gte: hace(14) } })
          .project({ estado: 1, updatedAt: 1, motivoRechazo: 1 })
          .sort({ updatedAt: -1 })
          .limit(MAX_ITEMS)
          .toArray();
        agregar(
          'solicitudes',
          'Mis solicitudes',
          solicitudes.map((s) => ({
            clave: `mi-sol:${s._id}:${s.estado}`,
            nivel: s.estado === 'rechazada' || s.estado === 'cancelada' ? 'peligro' : s.estado === 'entregada' ? 'ok' : 'info',
            texto: `Tu solicitud ${ESTADO_SOLICITUD[s.estado] ?? s.estado}`,
            detalle: s.motivoRechazo ? `Motivo: ${s.motivoRechazo}` : undefined,
            enlace: `/solicitudes/${s._id}`,
            fecha: s.updatedAt,
          })),
        );
        const ids = await this.col('solicitudes').find({ organizacionId: org._id }).project({ _id: 1 }).toArray();
        const entregas = await this.col('entregas')
          .find({ activo: true, solicitudId: { $in: ids.map((x) => x._id) }, fecha: { $gte: hace(14) } })
          .project({ codigo: 1, fecha: 1, personas: 1 })
          .sort({ fecha: -1 })
          .limit(MAX_ITEMS)
          .toArray();
        agregar(
          'entregas',
          'Entregas recibidas',
          entregas.map((e) => ({
            clave: `mi-ent:${e._id}`,
            nivel: 'ok',
            texto: `Entrega ${e.codigo} registrada`,
            detalle: e.personas ? `Para ${e.personas} persona(s)` : undefined,
            enlace: '/',
            fecha: e.fecha,
          })),
        );
      }
    }

    if (u.rol === 'donante') {
      const don = await this.col('donantes').findOne({ usuarioId: yo }, { projection: { _id: 1 } });
      if (don) {
        const donaciones = await this.col('donaciones')
          .find({ donanteId: don._id, activo: true, estado: { $in: ['programada', 'recibida', 'rechazada'] }, updatedAt: { $gte: hace(14) } })
          .project({ estado: 1, pesoKg: 1, updatedAt: 1, fecha: 1 })
          .sort({ updatedAt: -1 })
          .limit(MAX_ITEMS)
          .toArray();
        agregar(
          'donaciones',
          'Mis donaciones',
          donaciones.map((d) => ({
            clave: `mi-don:${d._id}:${d.estado}`,
            nivel: d.estado === 'rechazada' ? 'peligro' : d.estado === 'recibida' ? 'ok' : 'info',
            texto:
              d.estado === 'recibida'
                ? `¡Gracias! Recibimos tu donación${d.pesoKg ? ` de ${d.pesoKg} kg` : ''}`
                : d.estado === 'programada'
                  ? `Tu donación quedó programada para el ${new Date(d.fecha).toLocaleDateString('es-BO', { timeZone: 'UTC' })}`
                  : 'Tu donación no pudo recibirse',
            enlace: '/',
            fecha: d.updatedAt,
          })),
        );
        const convenios = await this.col('convenios')
          .find({ donanteId: don._id, activo: true, estado: 'vigente', 'vigencia.hasta': { $gte: hoy, $lte: new Date(hoy.getTime() + 30 * DIA) } })
          .project({ 'vigencia.hasta': 1 })
          .toArray();
        agregar(
          'convenios',
          'Mi convenio',
          convenios.map((c) => ({
            clave: `mi-conv:${c._id}`,
            nivel: 'atencion',
            texto: `Tu convenio vence el ${new Date(c.vigencia.hasta).toLocaleDateString('es-BO', { timeZone: 'UTC' })}`,
            detalle: 'Escríbenos para renovarlo',
            enlace: '/mensajes',
            fecha: c.vigencia.hasta,
          })),
        );
      }
    }

    // Orden fijo: primero lo que más urge
    const ORDEN = ['urgente', 'preparar', 'notificaciones', 'reclamo', 'vencimientos', 'solicitudes', 'aprobaciones', 'duda', 'donaciones', 'entregas', 'convenios', 'sugerencia', 'otro'];
    const lista = [...grupos.values()].sort((a, b) => ORDEN.indexOf(a.tema) - ORDEN.indexOf(b.tema));
    return { generado: new Date(), grupos: lista };
  }
}

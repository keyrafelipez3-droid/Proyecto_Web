import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { AccionBitacora, Bitacora } from './schemas/bitacora.schema';
import { Pagina } from '../common/dto/listar-query.dto';
import { ListarBitacoraDto } from './dto/listar-bitacora.dto';
import { ipActual } from '../common/contexto';

const OCULTOS = new Set(['password', 'firma', 'resetHash', 'totpSecreto', 'totpPendiente']);

/** Compara el documento anterior con los cambios pedidos y devuelve solo los campos que de verdad cambiaron. */
export function diferencias(antes: Record<string, unknown> | null | undefined, cambios: Record<string, unknown>) {
  const salida: { campo: string; antes: unknown; despues: unknown }[] = [];
  const plano = (v: unknown) => (v instanceof Date ? v.toISOString() : v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);
  for (const [campo, nuevo] of Object.entries(cambios ?? {})) {
    if (OCULTOS.has(campo) || nuevo === undefined) continue;
    const viejo = antes?.[campo];
    const a = plano(viejo);
    const d = plano(nuevo);
    if (JSON.stringify(a) === JSON.stringify(d)) continue;
    // Fechas guardadas vs. "AAAA-MM-DD" enviado: iguales si es el mismo día
    if (typeof a === 'string' && typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(a) && a.slice(0, 10) === d.slice(0, 10) && d.length === 10) continue;
    salida.push({ campo, antes: a ?? null, despues: d ?? null });
  }
  return salida;
}

@Injectable()
export class BitacoraService {
  private readonly logger = new Logger(BitacoraService.name);

  constructor(@InjectModel(Bitacora.name) private readonly model: Model<Bitacora>) {}

  async registrar(
    usuarioId: string | Types.ObjectId | undefined | null,
    accion: AccionBitacora,
    tabla: string,
    registroId?: string | Types.ObjectId | null,
    session?: ClientSession,
    extra: { cambios?: { campo: string; antes: unknown; despues: unknown }[]; detalle?: string } = {},
  ): Promise<void> {
    try {
      await this.model.create(
        [
          {
            usuarioId: usuarioId ? new Types.ObjectId(String(usuarioId)) : undefined,
            accion,
            tabla,
            registroId: registroId ? new Types.ObjectId(String(registroId)) : undefined,
            fecha: new Date(),
            ip: ipActual(),
            cambios: extra.cambios?.length ? extra.cambios : undefined,
            detalle: extra.detalle,
          },
        ],
        { session },
      );
    } catch (e) {
      this.logger.error(`No se pudo registrar en bitácora: ${(e as Error).message}`);
    }
  }

  async listar(query: ListarBitacoraDto): Promise<Pagina<Bitacora>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const filtro: Record<string, unknown> = {};
    if (query.tabla) filtro.tabla = query.tabla;
    if (query.accion) filtro.accion = query.accion;
    if (query.usuarioId) filtro.usuarioId = new Types.ObjectId(query.usuarioId);
    if (query.registroId) filtro.registroId = new Types.ObjectId(query.registroId);
    if (query.desde || query.hasta) {
      // Días de Bolivia (UTC-4)
      filtro.fecha = {
        ...(query.desde ? { $gte: new Date(`${query.desde}T04:00:00.000Z`) } : {}),
        ...(query.hasta ? { $lt: new Date(new Date(`${query.hasta}T04:00:00.000Z`).getTime() + 86400000) } : {}),
      };
    }
    const [data, total] = await Promise.all([
      this.model
        .find(filtro)
        .sort({ fecha: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('usuarioId', 'nombre email')
        .lean(),
      this.model.countDocuments(filtro),
    ]);
    return { data: data as Bitacora[], total, page, limit };
  }
}

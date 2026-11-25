import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { AccionBitacora, Bitacora } from './schemas/bitacora.schema';
import { Pagina } from '../common/dto/listar-query.dto';
import { ListarBitacoraDto } from './dto/listar-bitacora.dto';

/**
 * Servicio global de auditoría. Cualquier módulo puede inyectarlo y llamar:
 *   this.bitacora.registrar(usuarioId, 'crear', 'donantes', registro._id)
 */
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
          },
        ],
        { session },
      );
    } catch (e) {
      // La bitácora nunca debe tumbar la operación principal.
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

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { BitacoraService } from '../bitacora/bitacora.service';
import { enTransaccion } from '../common/transaccion';
import { Pagina } from '../common/dto/listar-query.dto';
import { Lote } from '../lotes/schemas/lote.schema';
import { LotesService } from '../lotes/lotes.service';
import { efectoEnDisponible, Movimiento, TipoMovimiento } from './schemas/movimiento.schema';
import { CreateMovimientoDto } from './dto/create-movimiento.dto';
import { ListarMovimientosDto } from './dto/listar-movimientos.dto';

@Injectable()
export class MovimientosService {
  constructor(
    @InjectModel(Movimiento.name) private readonly model: Model<Movimiento>,
    @InjectModel(Lote.name) private readonly lotes: Model<Lote>,
    private readonly bitacora: BitacoraService,
    @InjectConnection() private readonly connection: Connection,
    private readonly lotesService: LotesService,
  ) {}

  async crear(dto: CreateMovimientoDto, usuarioId: string) {
    const tipo = dto.tipo as TipoMovimiento;
    if (tipo === 'entrada' || tipo === 'salida') {
      throw new BadRequestException('Las entradas se generan al recibir alimentos y las salidas al registrar entregas');
    }
    return enTransaccion(this.connection, async (session) => {
      const lote = await this.lotes.findById(dto.loteId).session(session ?? null);
      if (!lote) throw new NotFoundException(`No existe el lote ${dto.loteId}`);
      if (!lote.activo) throw new BadRequestException('El lote está desactivado');
      if (lote.retenido && tipo !== 'merma') {
        throw new BadRequestException(`El lote ${lote.codigo} está retenido por un retiro de producto: solo se puede dar de baja (merma) o liberarlo desde el retiro`);
      }

      let cantidad = Number(dto.cantidad ?? 0);
      const extra: Record<string, unknown> = {};

      if (tipo === 'merma') {
        if (cantidad <= 0) throw new BadRequestException('La cantidad debe ser mayor a 0');
        if (cantidad > lote.disponible) {
          throw new BadRequestException(
            `No hay suficiente disponible en el lote ${lote.codigo} (disponible: ${lote.disponible}, pedido: ${cantidad})`,
          );
        }
      } else if (tipo === 'ajuste') {
        if (cantidad === 0) throw new BadRequestException('Un ajuste no puede ser 0');
        if (lote.disponible + cantidad < 0) {
          throw new BadRequestException(
            `El ajuste dejaría el lote ${lote.codigo} en negativo (disponible: ${lote.disponible})`,
          );
        }
        if (lote.disponible + cantidad > lote.cantidad + 1e-9) {
          throw new BadRequestException(
            `Un ajuste no puede dejar el lote ${lote.codigo} con más de lo que ingresó (${lote.cantidad}). Si llegó más producto, regístralo como una donación o compra nueva`,
          );
        }
      } else if (tipo === 'traslado') {
        if (String(lote.ubicacionId) === dto.ubicacionDestinoId) {
          throw new BadRequestException('El lote ya está en esa ubicación');
        }
        const existe = await this.connection
          .collection('ubicaciones')
          .findOne({ _id: new Types.ObjectId(dto.ubicacionDestinoId), activo: true }, { session });
        if (!existe) throw new BadRequestException('La ubicación de destino no existe o está inactiva');
        await this.lotesService.validarAlmacenamiento(String(lote.productoId), dto.ubicacionDestinoId!, undefined, session);
        cantidad = lote.disponible;
        extra.ubicacionOrigenId = lote.ubicacionId;
        extra.ubicacionDestinoId = new Types.ObjectId(dto.ubicacionDestinoId);
        lote.ubicacionId = new Types.ObjectId(dto.ubicacionDestinoId);
      }

      lote.disponible = Math.round((lote.disponible + efectoEnDisponible(tipo, cantidad)) * 1000) / 1000;
      await lote.save({ session });

      const [mov] = await this.model.create(
        [
          {
            loteId: lote._id,
            tipo,
            cantidad,
            ...extra,
            responsableId: new Types.ObjectId(usuarioId),
            motivo: dto.motivo,
            fecha: new Date(),
          },
        ],
        { session },
      );
      await this.bitacora.registrar(usuarioId, 'crear', 'movimientos', mov._id, session);
      return { movimiento: mov.toObject(), lote: { _id: lote._id, codigo: lote.codigo, disponible: lote.disponible, ubicacionId: lote.ubicacionId } };
    });
  }

  async listar(query: ListarMovimientosDto): Promise<Pagina<Movimiento>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const filtro: Record<string, unknown> = {};
    if (query.loteId) filtro.loteId = new Types.ObjectId(query.loteId);
    if (query.tipo) filtro.tipo = query.tipo;
    const [data, total] = await Promise.all([
      this.model
        .find(filtro)
        .sort({ fecha: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate([
          { path: 'loteId', select: 'codigo productoId', populate: { path: 'productoId', select: 'nombre unidad' } },
          { path: 'responsableId', select: 'nombre' },
          { path: 'ubicacionDestinoId', select: 'nombre' },
        ])
        .lean(),
      this.model.countDocuments(filtro),
    ]);
    return { data: data as Movimiento[], total, page, limit };
  }

  async buscarPorId(id: string) {
    const mov = await this.model.findById(id).lean();
    if (!mov) throw new NotFoundException(`No existe el movimiento ${id}`);
    return mov;
  }
}

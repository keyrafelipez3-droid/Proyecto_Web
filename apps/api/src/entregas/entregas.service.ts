import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { ClientSession, Connection, isValidObjectId, Model, Types } from 'mongoose';
import { AvisosService } from '../avisos/avisos.service';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { enTransaccion } from '../common/transaccion';
import { Lote } from '../lotes/schemas/lote.schema';
import { Movimiento } from '../movimientos/schemas/movimiento.schema';
import { Solicitud } from '../solicitudes/schemas/solicitud.schema';
import { Entrega } from './schemas/entrega.schema';
import { CreateEntregaDto } from './dto/create-entrega.dto';
import { diaLocal, hoyCompacto, hoyLocal, inicioDeHoy } from '../common/fechas';
import { ListarQueryDto } from '../common/dto/listar-query.dto';

const redondo = (n: number) => Math.round(n * 1000) / 1000;

@Injectable()
export class EntregasService extends BaseCrudService<Entrega> {
  protected readonly tabla = 'entregas';
  protected camposBusqueda = ['codigo', 'recibidoPor.nombre'];
  protected desactivacion = { activo: false };
  protected populate = [
    {
      path: 'solicitudId',
      select: 'organizacionId emergenciaId prioridad estado',
      populate: [
        { path: 'organizacionId', select: 'nombre tipo zona' },
        { path: 'emergenciaId', select: 'tipo zona' },
      ],
    },
    { path: 'items.productoId', select: 'nombre unidad' },
    { path: 'items.loteId', select: 'codigo vencimiento' },
    { path: 'responsableId', select: 'nombre' },
    { path: 'comprobanteId', select: 'url formato' },
  ];
  protected filtrosPermitidos = ['solicitudId'];

  constructor(
    @InjectModel(Entrega.name) model: Model<Entrega>,
    @InjectModel(Solicitud.name) private readonly solicitudes: Model<Solicitud>,
    @InjectModel(Lote.name) private readonly lotes: Model<Lote>,
    @InjectModel(Movimiento.name) private readonly movimientos: Model<Movimiento>,
    bitacora: BitacoraService,
    @InjectConnection() private readonly connection: Connection,
    private readonly avisos: AvisosService,
  ) {
    super(model, bitacora);
  }

  async listarParaOrganizacion(organizacionId: string, query: ListarQueryDto & Record<string, unknown>) {
    if (!isValidObjectId(organizacionId)) throw new BadRequestException('La organización no tiene un id válido');

    const solicitudes = await this.solicitudes.distinct('_id', { organizacionId });
    return this.listarConFiltro(query, {
      $and: [this.construirFiltro(query), { solicitudId: { $in: solicitudes } }],
    });
  }

  private async siguienteCodigo(session?: ClientSession) {
    const prefijo = `E-${hoyCompacto()}-`;
    const ultimo = await this.model
      .findOne({ codigo: { $regex: `^${prefijo}` } })
      .sort({ codigo: -1 })
      .session(session ?? null)
      .lean();
    const n = ultimo ? Number(ultimo.codigo.slice(prefijo.length)) + 1 : 1;
    return `${prefijo}${String(n).padStart(3, '0')}`;
  }

  async registrar(dto: CreateEntregaDto, usuarioId: string) {
    // El acta de entrega registra algo que ya pasó: una fecha futura falsearía los informes.
    if (dto.fecha && diaLocal(dto.fecha) > hoyLocal()) {
      throw new BadRequestException('La fecha de la entrega no puede ser posterior a hoy');
    }
    if (dto.comprobanteId) {
      const existe = await this.connection.collection('archivos').countDocuments({ _id: new Types.ObjectId(dto.comprobanteId) });
      if (!existe) throw new BadRequestException('El comprobante no existe: súbelo de nuevo');
    }
    const r = await this.registrarEnTransaccion(dto, usuarioId);
    const sol = await this.solicitudes.findById(dto.solicitudId).lean();
    await this.avisos.aOrganizacion(sol?.organizacionId, {
      titulo: `Entrega ${r.entrega.codigo} registrada`,
      texto: `Se registró la entrega de ${r.entrega.items.length} lote(s) a tu organización. Tu solicitud quedó ${r.solicitud.estado}.`,
      enlace: '/',
    });
    return r;
  }

  private async registrarEnTransaccion(dto: CreateEntregaDto, usuarioId: string) {
    return enTransaccion(this.connection, async (session) => {
      const solicitud = await this.solicitudes.findById(dto.solicitudId).session(session ?? null);
      if (!solicitud) throw new NotFoundException('La solicitud no existe');
      if (!['aprobada', 'parcial'].includes(solicitud.estado)) {
        throw new BadRequestException(`La solicitud está ${solicitud.estado}: solo se entregan solicitudes aprobadas`);
      }

      const pendiente = new Map<string, number>();
      for (const p of solicitud.productos) {
        pendiente.set(String(p.productoId), redondo(p.cantidad - (p.entregado ?? 0)));
      }

      const pedido =
        dto.items && dto.items.length > 0
          ? dto.items
          : [...pendiente.entries()].filter(([, c]) => c > 0).map(([productoId, cantidad]) => ({ productoId, cantidad, loteId: undefined }));
      if (pedido.length === 0) throw new BadRequestException('La solicitud ya fue entregada por completo');

      const hoy = inicioDeHoy();
      const codigo = await this.siguienteCodigo(session);
      const items: { loteId: Types.ObjectId; productoId: Types.ObjectId; cantidad: number; movimientoId: Types.ObjectId }[] = [];
      const faltantes: string[] = [];

      for (const it of pedido) {
        const falta = pendiente.get(it.productoId);
        if (falta === undefined) throw new BadRequestException('Uno de los productos no está en la solicitud');
        if (it.cantidad > falta + 1e-9) {
          throw new BadRequestException(`Se pide entregar ${it.cantidad} pero a la solicitud solo le faltan ${falta}`);
        }

        const filtro: Record<string, unknown> = {
          productoId: new Types.ObjectId(it.productoId),
          activo: true,
          retenido: { $ne: true },
          disponible: { $gt: 0 },
          // Lo vencido nunca se entrega; pasado el "consumo preferente" sí, si el envase está íntegro (FEBA)
          $or: [{ vencimiento: { $exists: false } }, { vencimiento: null }, { vencimiento: { $gte: hoy } }, { tipoFecha: 'consumo_preferente' }],
        };
        if (it.loteId) filtro._id = new Types.ObjectId(it.loteId);
        const candidatos = await this.lotes
          .find(filtro)
          .sort({ vencimiento: 1, createdAt: 1 })
          .session(session ?? null);

        let resta = redondo(it.cantidad);
        for (const lote of candidatos) {
          if (resta <= 0) break;
          const toma = redondo(Math.min(resta, lote.disponible));
          const actualizado = await this.lotes.findOneAndUpdate(
            { _id: lote._id, disponible: { $gte: toma } },
            { $inc: { disponible: -toma } },
            { new: true, session },
          );
          if (!actualizado) continue;
          const [mov] = await this.movimientos.create(
            [
              {
                loteId: lote._id,
                tipo: 'salida',
                cantidad: toma,
                responsableId: new Types.ObjectId(usuarioId),
                motivo: `Entrega ${codigo}`,
                fecha: new Date(),
              },
            ],
            { session },
          );
          items.push({ loteId: lote._id, productoId: lote.productoId, cantidad: toma, movimientoId: mov._id });
          resta = redondo(resta - toma);
        }
        if (resta > 0) {
          const prod = await this.connection.collection('productos').findOne({ _id: new Types.ObjectId(it.productoId) });
          faltantes.push(`${prod?.nombre ?? 'producto'}: faltan ${resta} ${prod?.unidad ?? ''}`.trim());
        }
        pendiente.set(it.productoId, redondo(falta - (it.cantidad - resta)));
      }

      if (faltantes.length > 0) {
        throw new BadRequestException(`No hay stock suficiente (sin contar lotes vencidos ni retenidos). ${faltantes.join('; ')}`);
      }

      for (const p of solicitud.productos) {
        p.entregado = redondo(p.cantidad - (pendiente.get(String(p.productoId)) ?? 0));
      }
      solicitud.estado = solicitud.productos.every((p) => p.entregado >= p.cantidad - 1e-9) ? 'entregada' : 'parcial';
      await solicitud.save({ session });

      const [entrega] = await this.model.create(
        [
          {
            codigo,
            solicitudId: solicitud._id,
            items,
            fecha: dto.fecha ? new Date(dto.fecha) : new Date(),
            recibidoPor: dto.recibidoPor,
            personas: dto.personas ?? 0,
            responsableId: new Types.ObjectId(usuarioId),
            comprobanteId: dto.comprobanteId ? new Types.ObjectId(dto.comprobanteId) : undefined,
            observaciones: dto.observaciones,
          },
        ],
        { session },
      );
      await this.bitacora.registrar(usuarioId, 'crear', this.tabla, entrega._id, session);
      return { entrega: entrega.toObject(), solicitud: { _id: solicitud._id, estado: solicitud.estado, productos: solicitud.productos } };
    });
  }
}

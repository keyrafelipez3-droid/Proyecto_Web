import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { AvisosService } from '../avisos/avisos.service';
import { montoEnLetras } from '../common/texto';
import { Constancia } from './schemas/constancia.schema';
import { EmitirConstanciaDto } from './dto/constancia.dto';

const r2 = (n: number) => Math.round(n * 100) / 100;

@Injectable()
export class ConstanciasService extends BaseCrudService<Constancia> {
  protected readonly tabla = 'constancias';
  protected camposBusqueda = ['codigo', 'donante.nombre', 'donante.nitCi'];
  protected populate = [{ path: 'emitidaPor', select: 'nombre' }];
  protected filtrosPermitidos = ['donanteId', 'origenId'];

  constructor(
    @InjectModel(Constancia.name) model: Model<Constancia>,
    bitacora: BitacoraService,
    private readonly avisos: AvisosService,
    private readonly config: ConfigService,
    @InjectConnection() private readonly connection: Connection,
  ) {
    super(model, bitacora);
  }

  /** Datos del Banco de Alimentos que salen en la constancia (variables de entorno en Render). */
  emisor() {
    return {
      razonSocial: this.config.get<string>('BAB_RAZON_SOCIAL') || 'Fundación Banco de Alimentos de Bolivia',
      nit: this.config.get<string>('BAB_NIT') || '',
      direccion: this.config.get<string>('BAB_DIRECCION') || '',
      ciudad: this.config.get<string>('BAB_CIUDAD') || 'Cochabamba',
      responsable: this.config.get<string>('BAB_RESPONSABLE_CONSTANCIAS') || '',
      cargo: this.config.get<string>('BAB_CARGO_RESPONSABLE') || '',
    };
  }

  private async siguienteNumero() {
    const ultimo = await this.model.findOne().sort({ numero: -1 }).lean();
    return (ultimo?.numero ?? 0) + 1;
  }

  async emitir(dto: EmitirConstanciaDto, usuarioId: string) {
    const existente = await this.model.findOne({ tipo: dto.tipo, origenId: new Types.ObjectId(dto.origenId), anulada: false }).lean();
    if (existente) return existente;
    const db = this.connection;
    let donanteId: Types.ObjectId;
    let fecha: Date;
    let detalle: { producto: string; unidad: string; cantidad: number; valorUnitario: number; subtotal: number }[] = [];
    let total = 0;
    let formaPago: string | undefined;
    let pesoKg: number | undefined;

    if (dto.tipo === 'especie') {
      const d = await db.collection('donaciones').findOne({ _id: new Types.ObjectId(dto.origenId), activo: true });
      if (!d) throw new NotFoundException('La donación no existe');
      if (d.estado !== 'recibida') throw new BadRequestException('Solo se emite constancia de una donación recibida (con sus lotes)');
      donanteId = d.donanteId;
      fecha = d.fecha;
      pesoKg = d.pesoKg;
      const lotes = await db
        .collection('lotes')
        .aggregate([
          { $match: { 'origen.tipo': 'donacion', 'origen.id': d._id } },
          { $lookup: { from: 'productos', localField: 'productoId', foreignField: '_id', as: 'p' } },
          { $set: { p: { $arrayElemAt: ['$p', 0] } } },
          { $group: { _id: '$productoId', cantidad: { $sum: '$cantidad' }, nombre: { $first: '$p.nombre' }, unidad: { $first: '$p.unidad' }, valorBs: { $first: '$p.valorBs' } } },
          { $sort: { nombre: 1 } },
        ])
        .toArray();
      const valores = new Map((dto.valores ?? []).map((v) => [v.productoId, v.valorUnitario]));
      const valorDe = (l: Record<string, any>) => valores.get(String(l._id)) ?? (Number(l.valorBs) > 0 ? Number(l.valorBs) : 0);
      const sinValor = lotes.filter((l) => !(valorDe(l) > 0));
      if (sinValor.length) {
        throw new BadRequestException(
          `Falta el valor en Bs de: ${sinValor.map((l) => l.nombre).join(', ')}. Cárgalo en Productos o escríbelo al emitir la constancia`,
        );
      }
      detalle = lotes.map((l) => {
        const valorUnitario = r2(valorDe(l));
        return { producto: l.nombre, unidad: l.unidad, cantidad: l.cantidad, valorUnitario, subtotal: r2(l.cantidad * valorUnitario) };
      });
      total = r2(detalle.reduce((s, x) => s + x.subtotal, 0));
    } else {
      const a = await db.collection('aportes').findOne({ _id: new Types.ObjectId(dto.origenId), activo: true });
      if (!a) throw new NotFoundException('El aporte no existe o está anulado');
      donanteId = a.donanteId;
      fecha = a.fecha;
      formaPago = a.formaPago;
      total = r2(a.monto);
    }
    if (!(total > 0)) throw new BadRequestException('El valor total debe ser mayor a 0');
    const donante = await db.collection('donantes').findOne({ _id: donanteId });
    if (!donante) throw new NotFoundException('El donante no existe');

    for (let intento = 0; intento < 3; intento++) {
      const numero = await this.siguienteNumero();
      const anio = new Date().getFullYear();
      try {
        const creada = await this.crear(
          {
            numero,
            codigo: `CD-${anio}-${String(numero).padStart(5, '0')}`,
            tipo: dto.tipo,
            origenId: new Types.ObjectId(dto.origenId),
            donanteId,
            donante: { nombre: donante.nombre, nitCi: donante.nitCi, tipo: donante.tipo, direccion: donante.direccion },
            fechaDonacion: fecha,
            detalle,
            formaPago,
            pesoKg,
            valorTotal: total,
            valorLiteral: montoEnLetras(total),
            emitidaPor: new Types.ObjectId(usuarioId),
          },
          usuarioId,
        );
        await this.avisos.aDonante(donanteId, {
          titulo: 'Tu constancia de donación está lista',
          texto: `Constancia ${(creada as Constancia).codigo} por Bs ${total.toFixed(2)}. Puedes verla e imprimirla desde tu portal.`,
          enlace: `/constancias/${(creada as { _id?: unknown })._id}`,
        });
        return creada;
      } catch (e) {
        // Dos personas emitiendo a la vez: el número se repite y se reintenta con el siguiente
        if ((e as { code?: number }).code !== 11000) throw e;
        // (el índice único por donación solo cuenta las no anuladas: una anulada se puede volver a emitir)
        const otra = await this.model.findOne({ tipo: dto.tipo, origenId: new Types.ObjectId(dto.origenId), anulada: false }).lean();
        if (otra) return otra;
      }
    }
    throw new ConflictException('No se pudo asignar un número a la constancia, inténtalo de nuevo');
  }

  async verPara(id: string, user: { sub: string; rol: string }) {
    const c = (await this.buscarPorId(id)) as Constancia & { _id: Types.ObjectId };
    if (user.rol === 'donante') {
      const d = await this.connection.collection('donantes').findOne({ usuarioId: new Types.ObjectId(user.sub) });
      if (!d || String(d._id) !== String(c.donanteId)) throw new ForbiddenException('Esta constancia no es tuya');
    }
    return { ...c, emisor: this.emisor() };
  }

  async delDonante(usuarioId: string) {
    const d = await this.connection.collection('donantes').findOne({ usuarioId: new Types.ObjectId(usuarioId) });
    if (!d) return [];
    return this.model.find({ donanteId: d._id }).sort({ numero: -1 }).lean();
  }

  async anular(id: string, motivo: string, usuarioId: string) {
    const c = await this.model.findById(id);
    if (!c) throw new NotFoundException('La constancia no existe');
    if (c.anulada) throw new BadRequestException('Ya está anulada');
    c.anulada = true;
    c.motivoAnulacion = motivo.trim();
    await c.save();
    await this.bitacora.registrar(usuarioId, 'desactivar', this.tabla, c._id, undefined, { detalle: `Anulada: ${motivo}` });
    return c.toObject();
  }
}

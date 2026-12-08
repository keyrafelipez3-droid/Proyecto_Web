import { Controller, Get, Injectable, Logger, Module, OnApplicationShutdown, OnModuleInit, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Connection } from 'mongoose';
import { AvisosService } from '../avisos/avisos.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { hoyLocal, inicioDeHoy } from '../common/fechas';

/**
 * Tareas diarias: avisos de vencimientos y monitoreo, y la política de conservación de datos personales.
 * Corren una vez por día (la primera vez que la API está despierta ese día; en Render gratis la API se duerme).
 */
@Injectable()
export class TareasService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(TareasService.name);
  private reloj?: NodeJS.Timeout;

  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly avisos: AvisosService,
    private readonly bitacora: BitacoraService,
    private readonly config: ConfigService,
  ) {}

  /** Meses que se guardan el carnet y el teléfono de quien firma una entrega (por defecto 24, como piden los bancos de Feeding America). */
  get mesesRetencion() {
    return Math.max(6, Number(this.config.get('RETENCION_DATOS_MESES')) || 24);
  }

  onModuleInit() {
    if (this.config.get('TAREAS_DESACTIVADAS') === '1') return;
    const intentar = () => this.ejecutarSiToca().catch((e) => this.logger.error(`Tareas diarias: ${(e as Error).message}`));
    setTimeout(intentar, 60_000).unref();
    this.reloj = setInterval(intentar, 60 * 60_000);
    this.reloj.unref();
  }

  onApplicationShutdown() {
    if (this.reloj) clearInterval(this.reloj);
  }

  private col(n: string) {
    return this.connection.collection(n);
  }

  /** Solo una instancia y una vez por día: la marca se guarda en la base. */
  async ejecutarSiToca() {
    const hoy = hoyLocal();
    try {
      const r = await this.col('tareas').findOneAndUpdate(
        { _id: 'diaria' as unknown as never, dia: { $ne: hoy } },
        { $set: { dia: hoy, inicio: new Date() } },
        { upsert: true, returnDocument: 'after' },
      );
      if (!r) return null;
    } catch (e) {
      if ((e as { code?: number }).code === 11000) return null; // ya corrió hoy
      throw e;
    }
    return this.ejecutar();
  }

  async ejecutar(usuarioId?: string) {
    const resumen = {
      vencimientos: await this.avisarVencimientos(),
      organizaciones: await this.avisarOrganizaciones(),
      informes: await this.recordarInformes(),
      anonimizadas: await this.aplicarRetencion(usuarioId),
      avisosBorrados: (await this.avisos.limpiarViejos()).deletedCount ?? 0,
    };
    await this.col('tareas').updateOne({ _id: 'diaria' as unknown as never }, { $set: { fin: new Date(), resumen } }, { upsert: true });
    this.logger.log(`Tareas diarias: ${JSON.stringify(resumen)}`);
    return resumen;
  }

  private async avisarVencimientos() {
    const hoy = inicioDeHoy();
    const en7 = new Date(hoy.getTime() + 7 * 86400000);
    const [porVencer, vencidos] = await Promise.all([
      this.col('lotes').countDocuments({ activo: true, retenido: { $ne: true }, disponible: { $gt: 0 }, vencimiento: { $gte: hoy, $lte: en7 } }),
      this.col('lotes').countDocuments({ activo: true, disponible: { $gt: 0 }, vencimiento: { $lt: hoy }, tipoFecha: { $ne: 'consumo_preferente' } }),
    ]);
    if (!porVencer && !vencidos) return 0;
    await this.avisos.aRoles(['coordinador', 'voluntario'], {
      titulo: 'Alimentos por vencer',
      texto: [
        porVencer ? `${porVencer} lote(s) vencen en los próximos 7 días: entrégalos primero.` : '',
        vencidos ? `${vencidos} lote(s) ya vencieron y siguen con stock: regístralos como merma.` : '',
      ]
        .filter(Boolean)
        .join(' '),
      enlace: '/lotes',
      tipo: vencidos ? 'peligro' : 'atencion',
    });
    return porVencer + vencidos;
  }

  private async avisarOrganizaciones() {
    const hoy = inicioDeHoy();
    const en30 = new Date(hoy.getTime() + 30 * 86400000);
    const orgs = await this.col('organizaciones')
      .find({
        estado: { $ne: 'inactiva' },
        $or: [{ proximaVisita: { $lt: hoy } }, { documentoVence: { $lte: en30 } }, { capacitadoVence: { $lte: en30 } }],
      })
      .toArray();
    for (const o of orgs) {
      const pendientes = [
        o.documentoVence && o.documentoVence <= en30 ? `la personería o el acuerdo ${o.documentoVence < hoy ? 'venció' : 'vence pronto'}` : '',
        o.capacitadoVence && o.capacitadoVence <= en30 ? `la capacitación en manipulación de alimentos ${o.capacitadoVence < hoy ? 'venció' : 'vence pronto'}` : '',
      ].filter(Boolean);
      if (pendientes.length) {
        await this.avisos.aOrganizacion(o._id, {
          titulo: 'Documentos por renovar',
          texto: `Para seguir recibiendo alimentos: ${pendientes.join(' y ')}. Envía el documento actualizado al Banco de Alimentos.`,
          tipo: 'atencion',
        });
      }
    }
    if (orgs.length) {
      await this.avisos.aRoles(['coordinador'], {
        titulo: 'Monitoreo de organizaciones',
        texto: `${orgs.length} organización(es) tienen la visita vencida o documentos por renovar.`,
        enlace: '/visitas',
        tipo: 'atencion',
        correo: false,
      });
    }
    return orgs.length;
  }

  /** Los días 5 y 10 del mes se recuerda el informe del mes anterior a quien no lo envió. */
  private async recordarInformes() {
    const dia = Number(hoyLocal().slice(8, 10));
    if (dia !== 5 && dia !== 10) return 0;
    const [a, m] = hoyLocal().split('-').map(Number);
    const mesPasado = new Date(Date.UTC(a, m - 2, 1)).toISOString().slice(0, 7);
    const informaron = await this.col('reportes_mensuales').distinct('organizacionId', { mes: mesPasado });
    const faltan = await this.col('organizaciones').find({ estado: 'verificada', _id: { $nin: informaron } }).toArray();
    for (const o of faltan) {
      await this.avisos.aOrganizacion(o._id, {
        titulo: `Envía tu informe de ${mesPasado}`,
        texto: 'Cuéntanos cuántas personas atendieron el mes pasado y cuántas raciones dieron. Toma un minuto desde tu portal.',
        tipo: 'info',
      });
    }
    return faltan.length;
  }

  /**
   * Conservación de datos personales: pasado el plazo, a las entregas se les quita el carnet y el teléfono
   * de quien recibió (queda el nombre como firma del acta). Las cifras y la trazabilidad no se pierden.
   */
  async aplicarRetencion(usuarioId?: string) {
    const limite = new Date();
    limite.setMonth(limite.getMonth() - this.mesesRetencion);
    const r = await this.col('entregas').updateMany(
      { fecha: { $lt: limite }, $or: [{ 'recibidoPor.ci': { $exists: true } }, { 'recibidoPor.telefono': { $exists: true } }] },
      { $unset: { 'recibidoPor.ci': '', 'recibidoPor.telefono': '' }, $set: { datosAnonimizados: new Date() } },
    );
    if (r.modifiedCount) {
      await this.bitacora.registrar(usuarioId, 'anonimizar', 'entregas', null, undefined, {
        detalle: `${r.modifiedCount} entrega(s) de hace más de ${this.mesesRetencion} meses sin carnet ni teléfono`,
      });
    }
    return r.modifiedCount;
  }

  async estado() {
    const t = await this.col('tareas').findOne({ _id: 'diaria' as unknown as never });
    return { ultimaEjecucion: t?.fin ?? null, dia: t?.dia ?? null, resumen: t?.resumen ?? null, mesesRetencion: this.mesesRetencion };
  }
}

@ApiTags('tareas')
@Controller('tareas')
export class TareasController {
  constructor(private readonly service: TareasService) {}

  @Get('estado')
  @Protegido('administrador')
  @ApiOperation({ summary: 'Última ejecución de las tareas diarias y plazo de conservación de datos personales' })
  estado() {
    return this.service.estado();
  }

  @Post('ejecutar')
  @Protegido('administrador')
  @ApiOperation({ summary: 'Ejecutar ahora las tareas diarias (avisos y conservación de datos)' })
  ejecutar(@UsuarioActual() u: UsuarioToken) {
    return this.service.ejecutar(u.sub);
  }
}

@Module({ controllers: [TareasController], providers: [TareasService] })
export class TareasModule {}

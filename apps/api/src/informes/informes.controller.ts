import { Controller, Get, Query, Res } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { Connection } from 'mongoose';
import { RouteConfig } from '@nestjs/platform-fastify';
import { Protegido } from '../common/auth/protegido.decorator';
import { InformesService, Rango } from './informes.service';
import { hoyLocal } from '../common/fechas';
import { BitacoraService } from '../bitacora/bitacora.service';
import { usuarioActualId } from '../common/contexto';

type Informe = Awaited<ReturnType<InformesService['inventario']>>;

@ApiTags('informes')
@Controller('informes')
export class InformesController {
  constructor(
    @InjectConnection() private readonly connection: Connection,
    private readonly informes: InformesService,
    private readonly bitacora: BitacoraService,
  ) {}

  private responder(informe: Informe, formato: string | undefined, nombre: string, res: FastifyReply) {
    if (formato === 'csv') {
      const fecha = hoyLocal();
      void this.bitacora.registrar(usuarioActualId(), 'descargar', 'informes', null, undefined, { detalle: `${nombre} (${informe.filas.length} filas)` });
      res
        .header('Content-Type', 'text/csv; charset=utf-8')
        .header('Content-Disposition', `attachment; filename="${nombre}-${fecha}.csv"`)
        .send(this.informes.aCsv(informe));
      return;
    }
    res.send(informe);
  }

  @Get('donaciones')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Donaciones y aportes por donante (?desde&hasta&formato=csv)' })
  @ApiQuery({ name: 'desde', required: false, example: '2026-11-01' })
  @ApiQuery({ name: 'hasta', required: false, example: '2026-11-30' })
  @ApiQuery({ name: 'formato', required: false, enum: ['json', 'csv'] })
  async donaciones(@Query() q: Rango & { formato?: string }, @Res() res: FastifyReply) {
    this.responder((await this.informes.donacionesPorDonante(q)) as unknown as Informe, q.formato, 'donaciones-por-donante', res);
  }

  @Get('entregas')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Entregas y personas beneficiadas por organización o emergencia (?desde&hasta&formato=csv)' })
  @ApiQuery({ name: 'desde', required: false })
  @ApiQuery({ name: 'hasta', required: false })
  @ApiQuery({ name: 'formato', required: false, enum: ['json', 'csv'] })
  async entregas(@Query() q: Rango & { formato?: string }, @Res() res: FastifyReply) {
    this.responder((await this.informes.entregasPorBeneficiario(q)) as unknown as Informe, q.formato, 'entregas-por-beneficiario', res);
  }

  @Get('kardex')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Kardex de un producto: entradas, salidas y saldo (?productoId&desde&hasta&formato=csv)' })
  @ApiQuery({ name: 'productoId', required: true })
  @ApiQuery({ name: 'desde', required: false })
  @ApiQuery({ name: 'hasta', required: false })
  @ApiQuery({ name: 'formato', required: false, enum: ['json', 'csv'] })
  async kardex(@Query() q: Rango & { productoId: string; formato?: string }, @Res() res: FastifyReply) {
    this.responder((await this.informes.kardex(q.productoId, q)) as unknown as Informe, q.formato, 'kardex', res);
  }

  @Get('aprovechamiento')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Kg donados, comprados, entregados y perdidos por mes, % aprovechado y CO2 evitado (?desde&hasta&formato=csv)' })
  @ApiQuery({ name: 'desde', required: false })
  @ApiQuery({ name: 'hasta', required: false })
  @ApiQuery({ name: 'formato', required: false, enum: ['json', 'csv'] })
  async aprovechamiento(@Query() q: Rango & { formato?: string }, @Res() res: FastifyReply) {
    this.responder((await this.informes.aprovechamiento(q)) as unknown as Informe, q.formato, 'aprovechamiento', res);
  }

  @Get('beneficiarios')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Personas atendidas por organización según sus informes mensuales, por edad y sexo (?desde&hasta&formato=csv)' })
  @ApiQuery({ name: 'desde', required: false })
  @ApiQuery({ name: 'hasta', required: false })
  @ApiQuery({ name: 'formato', required: false, enum: ['json', 'csv'] })
  async beneficiarios(@Query() q: Rango & { formato?: string }, @Res() res: FastifyReply) {
    this.responder((await this.informes.beneficiarios(q)) as unknown as Informe, q.formato, 'personas-atendidas', res);
  }

  @Get('alertas')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Alertas del tablero y avance de las campañas de acopio' })
  alertas() {
    return this.informes.alertas();
  }

  @Get('tendencia')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Kg recibidos y personas beneficiadas por mes (últimos 6 meses)' })
  tendencia() {
    return this.informes.tendencia(6);
  }

  @Get('mapa')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Organizaciones, donantes, centros de acopio, emergencias y equipo por departamento de Bolivia' })
  mapa() {
    return this.informes.mapa();
  }

  @Get('panorama')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Frecuencia por día, distribución del peso de las donaciones, red donante → beneficiario y tipos de organización' })
  panorama() {
    return this.informes.panorama();
  }

  @Get('inventario')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Inventario actual por lote con estado de vencimiento (?formato=csv)' })
  @ApiQuery({ name: 'formato', required: false, enum: ['json', 'csv'] })
  async inventario(@Query('formato') formato: string | undefined, @Res() res: FastifyReply) {
    this.responder(await this.informes.inventario(), formato, 'inventario', res);
  }

  @Get('impacto')
  @RouteConfig({ rateLimit: { max: 30, timeWindow: '1 minute' } })
  @ApiOperation({ summary: 'Cifras públicas de impacto para la página de presentación (sin datos personales ni dinero)' })
  async impacto() {
    const c = (nombre: string) => this.connection.collection(nombre);
    const sumar = async (col: string, campo: string, match: object) => {
      const [r] = await c(col)
        .aggregate([{ $match: match }, { $group: { _id: null, t: { $sum: `$${campo}` } } }])
        .toArray();
      return Math.round(Number(r?.t ?? 0));
    };
    const [kgRecibidos, personasBeneficiadas, entregas, organizaciones, donantes, mapa, kilos, atendidas] = await Promise.all([
      sumar('donaciones', 'pesoKg', { activo: true, estado: 'recibida' }),
      sumar('entregas', 'personas', { activo: true }),
      c('entregas').countDocuments({ activo: true }),
      c('organizaciones').countDocuments({ estado: 'verificada' }),
      c('donantes').countDocuments({ activo: true }),
      this.informes.mapa(),
      this.informes.kilosTotales(),
      this.informes.personasAtendidas(),
    ]);
    // Solo cantidades por departamento: sin nombres, puntos exactos, equipo ni emergencias
    const departamentos = Object.fromEntries(
      Object.entries(mapa.departamentos).map(([dep, n]) => [dep, { organizaciones: n.organizaciones, donantes: n.donantes, acopio: n.acopio }]),
    );
    return {
      kgRecibidos,
      kgEntregados: Math.round(kilos.kgEntregados),
      co2EvitadoKg: kilos.co2EvitadoKg,
      personasBeneficiadas,
      personasAtendidasMes: atendidas.personas,
      entregas,
      organizaciones,
      donantes,
      departamentos,
      actualizado: new Date().toISOString(),
    };
  }

  @Get('resumen')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Números del tablero: donantes, donaciones, kg recibidos, lotes, saldo' })
  async resumen() {
    const c = (nombre: string) => this.connection.collection(nombre);
    const sumar = async (col: string, campo: string, match: object) => {
      const [r] = await c(col)
        .aggregate([{ $match: match }, { $group: { _id: null, t: { $sum: `$${campo}` } } }])
        .toArray();
      return Math.round(Number(r?.t ?? 0) * 100) / 100;
    };
    const [solicitudesPendientes, entregas] = await Promise.all([
      c('solicitudes').countDocuments({ estado: { $in: ['pendiente', 'aprobada', 'parcial'] } }),
      c('entregas').countDocuments({ activo: true }),
    ]);
    const personasBeneficiadas = await sumar('entregas', 'personas', { activo: true });
    const [donantes, organizaciones, emergenciasActivas, donaciones, lotesActivos] = await Promise.all([
      c('donantes').countDocuments({ activo: true }),
      c('organizaciones').countDocuments({ estado: 'verificada' }),
      c('emergencias').countDocuments({ estado: 'activa' }),
      c('donaciones').countDocuments({ activo: true }),
      c('lotes').countDocuments({ activo: true, disponible: { $gt: 0 } }),
    ]);
    const kgRecibidos = await sumar('donaciones', 'pesoKg', { activo: true, estado: 'recibida' });
    const aportes = await sumar('aportes', 'monto', { activo: true });
    const kilos = await this.informes.kilosTotales();
    const atendidas = await this.informes.personasAtendidas();
    const compras = await sumar('compras', 'total', { activo: true });
    return {
      donantes,
      organizacionesVerificadas: organizaciones,
      emergenciasActivas,
      donaciones,
      kgRecibidos,
      lotesActivos,
      totalAportes: aportes,
      totalCompras: compras,
      saldo: Math.round((aportes - compras) * 100) / 100,
      solicitudesPendientes,
      entregas,
      personasBeneficiadas,
      ...kilos,
      personasAtendidasMes: atendidas.personas,
      organizacionesQueInforman: atendidas.organizacionesQueInforman,
    };
  }
}

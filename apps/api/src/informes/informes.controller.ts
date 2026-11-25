import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Connection } from 'mongoose';
import { Protegido } from '../common/auth/protegido.decorator';

/** Informes: por ahora solo el resumen del tablero. Los informes completos van después del avance. */
@ApiTags('informes')
@Controller('informes')
export class InformesController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get('resumen')
  @Protegido()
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
    };
  }
}

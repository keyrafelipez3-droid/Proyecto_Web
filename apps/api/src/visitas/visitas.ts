import { BadRequestException, Body, Controller, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Query } from '@nestjs/common';
import { InjectConnection, InjectModel, MongooseModule } from '@nestjs/mongoose';
import { ApiOperation, ApiProperty, ApiPropertyOptional, ApiQuery, ApiTags } from '@nestjs/swagger';
import { IsArray, IsDateString, IsEnum, IsMongoId, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';
import { Connection, Model, Types } from 'mongoose';
import { BaseCrudService } from '../common/crud/base-crud.service';
import { BitacoraService } from '../bitacora/bitacora.service';
import { AvisosService } from '../avisos/avisos.service';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe';
import { ListarQueryDto } from '../common/dto/listar-query.dto';
import { hoyLocal } from '../common/fechas';
import { PUNTOS_VISITA, RESULTADOS_VISITA, Visita, VisitaSchema } from './visita.schema';

export class CrearVisitaDto {
  @ApiProperty() @IsMongoId({ message: 'Elige la organización' }) organizacionId: string;
  @ApiProperty({ example: '2026-12-08' }) @IsDateString() fecha: string;
  @ApiProperty({ description: `Un true/false por punto: ${PUNTOS_VISITA.map((p) => p.clave).join(', ')}` })
  @IsObject()
  lista: Record<string, boolean>;
  @ApiProperty({ enum: RESULTADOS_VISITA }) @IsEnum(RESULTADOS_VISITA, { message: 'resultado debe ser aprobada, observada o suspendida' }) resultado: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) observaciones?: string;
  @ApiPropertyOptional({ description: 'Vacío = en 12 meses si se aprueba, en 3 si quedó observada' }) @IsOptional() @IsDateString() proximaVisita?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @IsMongoId({ each: true }) archivos?: string[];
}


const sumarMeses = (fecha: Date, meses: number) => {
  const d = new Date(fecha);
  d.setUTCMonth(d.getUTCMonth() + meses);
  return d;
};

@Injectable()
export class VisitasService extends BaseCrudService<Visita> {
  protected readonly tabla = 'visitas';
  protected camposBusqueda = ['observaciones'];
  protected populate = [
    { path: 'organizacionId', select: 'nombre tipo zona' },
    { path: 'responsableId', select: 'nombre' },
    { path: 'archivos', select: 'url formato tipo' },
  ];
  protected filtrosPermitidos = ['organizacionId', 'resultado'];

  constructor(
    @InjectModel(Visita.name) model: Model<Visita>,
    bitacora: BitacoraService,
    private readonly avisos: AvisosService,
    @InjectConnection() private readonly connection: Connection,
  ) {
    super(model, bitacora);
  }

  async registrar(dto: CrearVisitaDto, usuarioId: string) {
    if (dto.fecha.slice(0, 10) > hoyLocal()) throw new BadRequestException('La fecha de la visita no puede ser futura');
    const org = await this.connection.collection('organizaciones').findOne({ _id: new Types.ObjectId(dto.organizacionId) });
    if (!org) throw new NotFoundException('La organización no existe');
    const lista: Record<string, boolean> = {};
    for (const p of PUNTOS_VISITA) lista[p.clave] = dto.lista?.[p.clave] === true;
    const cumplidos = Object.values(lista).filter(Boolean).length;
    if (dto.resultado === 'aprobada' && !lista.sinCobro) throw new BadRequestException('No se puede aprobar una organización que cobra o vende los alimentos donados');
    if (dto.resultado === 'aprobada' && !lista.sinDiscriminacion) throw new BadRequestException('No se puede aprobar una organización que discrimina');
    if (dto.resultado !== 'aprobada' && !dto.observaciones?.trim()) throw new BadRequestException('Escribe qué debe corregir la organización');
    const fecha = new Date(`${dto.fecha.slice(0, 10)}T12:00:00.000Z`);
    const proxima = dto.proximaVisita ? new Date(`${dto.proximaVisita.slice(0, 10)}T12:00:00.000Z`) : sumarMeses(fecha, dto.resultado === 'aprobada' ? 12 : 3);
    const visita = await this.crear(
      {
        ...dto,
        fecha,
        lista,
        cumplidos,
        total: PUNTOS_VISITA.length,
        proximaVisita: proxima,
        responsableId: new Types.ObjectId(usuarioId),
        organizacionId: new Types.ObjectId(dto.organizacionId),
        archivos: (dto.archivos ?? []).map((a) => new Types.ObjectId(a)),
      },
      usuarioId,
    );
    const estado = dto.resultado === 'suspendida' ? 'inactiva' : dto.resultado === 'aprobada' ? 'verificada' : org.estado;
    await this.connection.collection('organizaciones').updateOne(
      { _id: org._id },
      { $set: { ultimaVisita: fecha, proximaVisita: proxima, resultadoVisita: dto.resultado, estado } },
    );
    if (estado !== org.estado) {
      await this.bitacora.registrar(usuarioId, 'editar', 'organizaciones', org._id, undefined, {
        cambios: [{ campo: 'estado', antes: org.estado, despues: estado }],
        detalle: `Por la visita del ${dto.fecha.slice(0, 10)}`,
      });
    }
    await this.avisos.aOrganizacion(org._id, {
      titulo: `Resultado de la visita del Banco de Alimentos: ${dto.resultado}`,
      texto:
        dto.resultado === 'aprobada'
          ? `Cumplieron ${cumplidos} de ${PUNTOS_VISITA.length} puntos. Gracias. Próxima visita: ${proxima.toISOString().slice(0, 10)}.`
          : `Cumplieron ${cumplidos} de ${PUNTOS_VISITA.length} puntos. Deben corregir: ${dto.observaciones}.${dto.resultado === 'suspendida' ? ' Las entregas quedan suspendidas hasta una nueva visita.' : ''}`,
      tipo: dto.resultado === 'aprobada' ? 'info' : 'atencion',
    });
    return visita;
  }
}

@ApiTags('visitas')
@Controller('visitas')
export class VisitasController {
  constructor(private readonly service: VisitasService) {}

  @Get('lista')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Puntos de la lista de chequeo de la visita' })
  lista() {
    return PUNTOS_VISITA;
  }

  @Get()
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Visitas de monitoreo a organizaciones' })
  @ApiQuery({ name: 'organizacionId', required: false })
  @ApiQuery({ name: 'resultado', required: false, enum: RESULTADOS_VISITA })
  listar(@Query() q: ListarQueryDto, @Query('organizacionId') organizacionId?: string, @Query('resultado') resultado?: string) {
    return this.service.listar({ ...q, organizacionId, resultado, orden: q.orden ?? 'fecha' });
  }

  @Get(':id')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Ver una visita' })
  ver(@Param('id', ParseObjectIdPipe) id: string) {
    return this.service.buscarPorId(id);
  }

  @Post()
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Registrar una visita: actualiza el estado de la organización (suspendida = inactiva) y la próxima visita' })
  crear(@Body() dto: CrearVisitaDto, @UsuarioActual() u: UsuarioToken) {
    return this.service.registrar(dto, u.sub);
  }

  @Patch(':id/desactivar')
  @Protegido('administrador')
  @ApiOperation({ summary: 'Anular una visita cargada por error' })
  desactivar(@Param('id', ParseObjectIdPipe) id: string, @UsuarioActual() u: UsuarioToken) {
    return this.service.desactivar(id, u.sub);
  }
}

@Module({
  imports: [MongooseModule.forFeature([{ name: Visita.name, schema: VisitaSchema }])],
  controllers: [VisitasController],
  providers: [VisitasService],
})
export class VisitasModule {}

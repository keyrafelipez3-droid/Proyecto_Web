import { BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module, Post, Query } from '@nestjs/common';
import { InjectConnection, InjectModel, MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiOperation, ApiProperty, ApiPropertyOptional, ApiQuery, ApiTags } from '@nestjs/swagger';
import { IsInt, IsMongoId, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { Connection, HydratedDocument, Model, SchemaTypes, Types } from 'mongoose';
import { BitacoraService } from '../bitacora/bitacora.service';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { hoyLocal } from '../common/fechas';

/**
 * Informe mensual de cada organización beneficiaria: cuántas personas distintas atendió y cuántas raciones
 * dio, por edad y sexo. Es el dato que piden la GFN (impacto), Oasis Insight (reporte mensual de
 * alimentación) y el gobierno. Evita contar dos veces a la misma gente sumando entregas.
 */
@Schema({ collection: 'reportes_mensuales', timestamps: true })
export class ReporteMensual {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Organizacion', required: true }) organizacionId: Types.ObjectId;
  @Prop({ required: true }) mes: string;
  @Prop({ required: true, min: 0 }) personas: number;
  @Prop({ min: 0, default: 0 }) raciones: number;
  @Prop({ min: 0, default: 0 }) ninos: number;
  @Prop({ min: 0, default: 0 }) adolescentes: number;
  @Prop({ min: 0, default: 0 }) adultos: number;
  @Prop({ min: 0, default: 0 }) adultosMayores: number;
  @Prop({ min: 0, default: 0 }) mujeres: number;
  @Prop({ min: 0, default: 0 }) hombres: number;
  @Prop({ min: 0, default: 0 }) conDiscapacidad: number;
  @Prop() observaciones?: string;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' }) usuarioId?: Types.ObjectId;
}
export type ReporteMensualDocument = HydratedDocument<ReporteMensual>;
export const ReporteMensualSchema = SchemaFactory.createForClass(ReporteMensual);
ReporteMensualSchema.index({ organizacionId: 1, mes: 1 }, { unique: true });

const entero = (desc: string) => ApiPropertyOptional({ example: 0, description: desc });

export class ReporteMensualDto {
  @ApiProperty({ example: '2026-11', description: 'Mes informado (AAAA-MM)' })
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'El mes debe ser AAAA-MM' })
  mes: string;

  @ApiProperty({ example: 45, description: 'Personas distintas atendidas en el mes' })
  @IsInt({ message: 'Las personas deben ser un número entero' })
  @Min(0)
  @Max(100000)
  personas: number;

  @entero('Raciones o platos servidos (comedores) o canastas entregadas') @IsOptional() @IsInt() @Min(0) @Max(10000000) raciones?: number;
  @entero('Niñas y niños de 0 a 11 años') @IsOptional() @IsInt() @Min(0) ninos?: number;
  @entero('Adolescentes de 12 a 17 años') @IsOptional() @IsInt() @Min(0) adolescentes?: number;
  @entero('Personas de 18 a 59 años') @IsOptional() @IsInt() @Min(0) adultos?: number;
  @entero('Personas de 60 años o más') @IsOptional() @IsInt() @Min(0) adultosMayores?: number;
  @entero('Mujeres') @IsOptional() @IsInt() @Min(0) mujeres?: number;
  @entero('Hombres') @IsOptional() @IsInt() @Min(0) hombres?: number;
  @entero('Personas con discapacidad') @IsOptional() @IsInt() @Min(0) conDiscapacidad?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) observaciones?: string;
}

export class ReporteDeStaffDto extends ReporteMensualDto {
  @ApiProperty({ description: 'Organización (cuando lo carga el equipo del banco)' })
  @IsMongoId()
  organizacionId: string;
}

/** Revisa que los desgloses cuadren con el total. Exportada para las pruebas. */
export function validarReporte(dto: ReporteMensualDto, hoy = hoyLocal()) {
  if (dto.mes > hoy.slice(0, 7)) throw new BadRequestException('No se puede informar un mes que todavía no llegó');
  const edades = (dto.ninos ?? 0) + (dto.adolescentes ?? 0) + (dto.adultos ?? 0) + (dto.adultosMayores ?? 0);
  if (edades > 0 && edades !== dto.personas) {
    throw new BadRequestException(`Por edades suman ${edades} y el total es ${dto.personas}: deben ser iguales`);
  }
  const sexos = (dto.mujeres ?? 0) + (dto.hombres ?? 0);
  if (sexos > dto.personas) throw new BadRequestException(`Mujeres y hombres suman ${sexos}, más que el total (${dto.personas})`);
  if ((dto.conDiscapacidad ?? 0) > dto.personas) throw new BadRequestException('Las personas con discapacidad no pueden ser más que el total');
}

@Injectable()
export class ReportesService {
  constructor(
    @InjectModel(ReporteMensual.name) private readonly model: Model<ReporteMensual>,
    private readonly bitacora: BitacoraService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async organizacionDe(usuarioId: string) {
    const o = await this.connection.collection('organizaciones').findOne({ usuarioId: new Types.ObjectId(usuarioId) });
    if (!o) throw new ForbiddenException('Tu usuario no está vinculado a ninguna organización');
    return o;
  }

  async guardar(organizacionId: Types.ObjectId, dto: ReporteMensualDto, usuarioId: string) {
    validarReporte(dto);
    const antes = await this.model.findOne({ organizacionId, mes: dto.mes }).lean();
    const r = await this.model.findOneAndUpdate(
      { organizacionId, mes: dto.mes },
      { $set: { ...dto, organizacionId, usuarioId: new Types.ObjectId(usuarioId) } },
      { upsert: true, new: true, runValidators: true },
    );
    // La ficha de la organización muestra las personas del último mes informado
    const ultimo = await this.model.findOne({ organizacionId }).sort({ mes: -1 }).lean();
    if (ultimo) await this.connection.collection('organizaciones').updateOne({ _id: organizacionId }, { $set: { personasAtendidas: ultimo.personas } });
    await this.bitacora.registrar(usuarioId, antes ? 'editar' : 'crear', 'reportes_mensuales', r._id, undefined, {
      detalle: `Mes ${dto.mes}: ${dto.personas} personas`,
    });
    return r.toObject();
  }

  delaOrganizacion(organizacionId: Types.ObjectId) {
    return this.model.find({ organizacionId }).sort({ mes: -1 }).limit(24).lean();
  }

  listar(q: { organizacionId?: string; mes?: string }) {
    const f: Record<string, unknown> = {};
    if (q.organizacionId && Types.ObjectId.isValid(q.organizacionId)) f.organizacionId = new Types.ObjectId(q.organizacionId);
    if (q.mes) f.mes = q.mes;
    return this.model.find(f).sort({ mes: -1 }).limit(500).populate('organizacionId', 'nombre tipo').lean();
  }
}

@ApiTags('reportes mensuales')
@Controller()
export class ReportesController {
  constructor(private readonly service: ReportesService) {}

  @Get('mi/organizacion/reportes')
  @Protegido('organizacion')
  @ApiOperation({ summary: 'Organización: mis informes mensuales (últimos 24)' })
  async mios(@UsuarioActual() u: UsuarioToken) {
    const o = await this.service.organizacionDe(u.sub);
    return this.service.delaOrganizacion(o._id);
  }

  @Post('mi/organizacion/reportes')
  @Protegido('organizacion')
  @ApiOperation({ summary: 'Organización: informar (o corregir) las personas atendidas y raciones de un mes' })
  async informar(@UsuarioActual() u: UsuarioToken, @Body() dto: ReporteMensualDto) {
    const o = await this.service.organizacionDe(u.sub);
    return this.service.guardar(o._id, dto, u.sub);
  }

  @Get('reportes-mensuales')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Informes mensuales de las organizaciones (?organizacionId&mes=AAAA-MM)' })
  @ApiQuery({ name: 'organizacionId', required: false })
  @ApiQuery({ name: 'mes', required: false })
  listar(@Query('organizacionId') organizacionId?: string, @Query('mes') mes?: string) {
    return this.service.listar({ organizacionId, mes });
  }

  @Post('reportes-mensuales')
  @Protegido('coordinador')
  @ApiOperation({ summary: 'Equipo del banco: cargar el informe mensual de una organización que lo entregó en papel' })
  cargar(@UsuarioActual() u: UsuarioToken, @Body() dto: ReporteDeStaffDto) {
    const { organizacionId, ...datos } = dto;
    return this.service.guardar(new Types.ObjectId(organizacionId), datos, u.sub);
  }
}

@Module({
  imports: [MongooseModule.forFeature([{ name: ReporteMensual.name, schema: ReporteMensualSchema }])],
  controllers: [ReportesController],
  providers: [ReportesService],
})
export class ReportesModule {}

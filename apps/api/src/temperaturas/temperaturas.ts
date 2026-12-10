import { BadRequestException, Body, Controller, Get, Injectable, Module, Post, Query } from '@nestjs/common';
import { InjectConnection, InjectModel, MongooseModule, Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { ApiOperation, ApiProperty, ApiPropertyOptional, ApiQuery, ApiTags } from '@nestjs/swagger';
import { IsMongoId, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Connection, HydratedDocument, Model, SchemaTypes, Types } from 'mongoose';
import { BitacoraService } from '../bitacora/bitacora.service';
import { AvisosService } from '../avisos/avisos.service';
import { Protegido } from '../common/auth/protegido.decorator';
import { UsuarioActual } from '../common/auth/usuario-actual.decorator';
import { UsuarioToken } from '../common/auth/roles';
import { fueraDeRango, RANGOS_FRIO } from '../common/frio';

/** Registro de temperatura de cámaras frías y congeladores (al menos una vez al día). Se guarda 2 años o más. */
@Schema({ collection: 'temperaturas', timestamps: true })
export class RegistroTemperatura {
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Ubicacion', required: true }) ubicacionId: Types.ObjectId;
  @Prop({ required: true }) valor: number;
  @Prop({ required: true }) fecha: Date;
  @Prop({ default: false }) fueraDeRango: boolean;
  @Prop() motivo?: string;
  @Prop() accion?: string;
  @Prop({ type: SchemaTypes.ObjectId, ref: 'Usuario' }) responsableId?: Types.ObjectId;
}
export type RegistroTemperaturaDocument = HydratedDocument<RegistroTemperatura>;
export const RegistroTemperaturaSchema = SchemaFactory.createForClass(RegistroTemperatura);
RegistroTemperaturaSchema.index({ ubicacionId: 1, fecha: -1 });

export class TemperaturaDto {
  @ApiProperty({ description: 'Cámara fría o congelador' }) @IsMongoId({ message: 'Elige la ubicación' }) ubicacionId: string;
  @ApiProperty({ example: 3.5, description: '°C' }) @IsNumber({}, { message: 'Escribe la temperatura en °C' }) @Min(-60) @Max(60) valor: number;
  @ApiPropertyOptional({ example: 'Se cerró bien la puerta y se movieron los lácteos a la otra cámara' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  accion?: string;
}

@Injectable()
export class TemperaturasService {
  constructor(
    @InjectModel(RegistroTemperatura.name) private readonly model: Model<RegistroTemperatura>,
    private readonly bitacora: BitacoraService,
    private readonly avisos: AvisosService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async registrar(dto: TemperaturaDto, usuarioId: string) {
    const u = await this.connection.collection('ubicaciones').findOne({ _id: new Types.ObjectId(dto.ubicacionId), activo: true });
    if (!u) throw new BadRequestException('La ubicación no existe o está inactiva');
    if (!RANGOS_FRIO[u.conservacion]) throw new BadRequestException(`"${u.nombre}" es de ambiente: la temperatura se registra en cámaras refrigeradas o congeladas`);
    const motivo = fueraDeRango(u.conservacion, dto.valor);
    if (motivo && !dto.accion?.trim()) {
      throw new BadRequestException(`${motivo}. Escribe qué se hizo (acción correctiva) para guardar el registro`);
    }
    const r = await this.model.create({
      ubicacionId: u._id,
      valor: dto.valor,
      fecha: new Date(),
      fueraDeRango: Boolean(motivo),
      motivo: motivo ?? undefined,
      accion: dto.accion?.trim() || undefined,
      responsableId: new Types.ObjectId(usuarioId),
    });
    await this.bitacora.registrar(usuarioId, 'crear', 'temperaturas', r._id, undefined, { detalle: `${u.nombre}: ${dto.valor} °C` });
    if (motivo) {
      await this.avisos.aRoles(['coordinador'], {
        titulo: `Temperatura fuera de rango en ${u.nombre}`,
        texto: `${motivo}. Acción: ${dto.accion}. Revisa los productos guardados ahí.`,
        enlace: '/temperaturas',
        tipo: 'peligro',
      });
    }
    return r.toObject();
  }

  async listar(q: { ubicacionId?: string; page?: number; limit?: number }) {
    const f: Record<string, unknown> = {};
    if (q.ubicacionId && Types.ObjectId.isValid(q.ubicacionId)) f.ubicacionId = new Types.ObjectId(q.ubicacionId);
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    const [data, total] = await Promise.all([
      this.model.find(f).sort({ fecha: -1 }).skip((page - 1) * limit).limit(limit).populate('ubicacionId', 'nombre conservacion').populate('responsableId', 'nombre').lean(),
      this.model.countDocuments(f),
    ]);
    return { data, total, page, limit };
  }

  /** Ubicaciones frías con su último registro: el tablero avisa si hoy todavía no se midió. */
  async estado() {
    const frias = await this.connection.collection('ubicaciones').find({ activo: true, conservacion: { $in: Object.keys(RANGOS_FRIO) } }).toArray();
    return Promise.all(
      frias.map(async (u) => {
        const ultimo = await this.model.findOne({ ubicacionId: u._id }).sort({ fecha: -1 }).lean();
        return { ubicacionId: u._id, nombre: u.nombre, conservacion: u.conservacion, rango: RANGOS_FRIO[u.conservacion].texto, ultimo };
      }),
    );
  }
}

@ApiTags('temperaturas')
@Controller('temperaturas')
export class TemperaturasController {
  constructor(private readonly service: TemperaturasService) {}

  @Get()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Registros de temperatura (?ubicacionId)' })
  @ApiQuery({ name: 'ubicacionId', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  listar(@Query('ubicacionId') ubicacionId?: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return this.service.listar({ ubicacionId, page: Number(page), limit: Number(limit) });
  }

  @Get('estado')
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Cada cámara fría o congelador con su rango y su último registro' })
  estado() {
    return this.service.estado();
  }

  @Post()
  @Protegido('coordinador', 'voluntario')
  @ApiOperation({ summary: 'Registrar la temperatura de una cámara (fuera de rango pide la acción correctiva y avisa al coordinador)' })
  registrar(@Body() dto: TemperaturaDto, @UsuarioActual() u: UsuarioToken) {
    return this.service.registrar(dto, u.sub);
  }
}

@Module({
  imports: [MongooseModule.forFeature([{ name: RegistroTemperatura.name, schema: RegistroTemperaturaSchema }])],
  controllers: [TemperaturasController],
  providers: [TemperaturasService],
})
export class TemperaturasModule {}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ESTADOS_DONACION, PUNTOS_RECEPCION } from '../schemas/donacion.schema';
import { TIPOS_FECHA } from '../../common/frio';

export class RechazoDto {
  @ApiProperty({ description: 'Id del producto rechazado' })
  @IsMongoId()
  productoId: string;

  @ApiProperty({ example: 5 })
  @IsNumber()
  @Min(0.01, { message: 'La cantidad rechazada debe ser mayor a cero' })
  cantidad: number;

  @ApiProperty({ example: 'Envase dañado' })
  @IsString()
  motivo: string;

  @ApiPropertyOptional({ description: 'Id de la foto (POST /api/archivos)' })
  @IsOptional()
  @IsMongoId()
  fotoId?: string;
}

export class LoteRecepcionDto {
  @ApiProperty({ description: 'Id del producto' })
  @IsMongoId()
  productoId: string;

  @ApiProperty({ example: 50 })
  @IsNumber()
  @Min(0.01)
  cantidad: number;

  @ApiPropertyOptional({ example: '2027-06-30' })
  @IsOptional()
  @IsDateString()
  vencimiento?: string;

  @ApiPropertyOptional({ description: 'Dónde se guarda el lote (por defecto, la ubicación de la donación). Obligatorio refrigerada para productos que requieren frío.' })
  @IsOptional()
  @IsMongoId()
  ubicacionId?: string;

  @ApiPropertyOptional({ enum: TIPOS_FECHA, default: 'vencimiento' })
  @IsOptional()
  @IsEnum(TIPOS_FECHA, { message: 'tipoFecha debe ser vencimiento o consumo_preferente' })
  tipoFecha?: string;

  @ApiPropertyOptional({ example: 'L2611A' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  loteFabricante?: string;

  @ApiPropertyOptional({ example: 4, description: 'Temperatura al recibir (°C); obligatoria si va a refrigerado o congelado' })
  @IsOptional()
  @IsNumber()
  @Min(-60)
  @Max(60)
  temperaturaRecepcion?: number;
}

export class CreateDonacionDto {
  @ApiProperty({ description: 'Id del donante' })
  @IsMongoId({ message: 'donanteId no es un id válido' })
  donanteId: string;

  @ApiPropertyOptional({ description: 'Id del convenio (opcional)' })
  @IsOptional()
  @IsMongoId()
  convenioId?: string;

  @ApiProperty({ enum: PUNTOS_RECEPCION, example: 'bodega' })
  @IsEnum(PUNTOS_RECEPCION, { message: 'punto debe ser: bodega, recojo o acopio' })
  punto: string;

  @ApiProperty({ description: 'Id de la ubicación donde se recibe' })
  @IsMongoId({ message: 'ubicacionId no es un id válido' })
  ubicacionId: string;

  @ApiPropertyOptional({ description: 'Id de la ubicación de acopio (campaña)' })
  @IsOptional()
  @IsMongoId()
  campanaId?: string;

  @ApiProperty({ example: '2026-11-24' })
  @IsDateString()
  fecha: string;

  @ApiPropertyOptional({ example: 120.5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  pesoKg?: number;

  @ApiPropertyOptional({ enum: ESTADOS_DONACION, default: 'anunciada' })
  @IsOptional()
  @IsEnum(ESTADOS_DONACION)
  estado?: string;

  @ApiPropertyOptional({ description: 'Voluntario que recibe (por defecto, el usuario del token)' })
  @IsOptional()
  @IsMongoId()
  voluntarioId?: string;

  @ApiPropertyOptional({ type: [RechazoDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RechazoDto)
  rechazos?: RechazoDto[];

  @ApiPropertyOptional({ type: [String], description: 'Ids de fotos/videos' })
  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  archivos?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  observaciones?: string;

  @ApiPropertyOptional({ example: '2026-12-10', description: 'Día del recojo (AAAA-MM-DD). Obligatorio si el punto es recojo y está programada.' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'El día del recojo debe ser AAAA-MM-DD' })
  recojoFecha?: string;

  @ApiPropertyOptional({ example: '09:30' })
  @IsOptional()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'La hora del recojo debe ser HH:MM (por ejemplo 09:30)' })
  recojoHora?: string;

  @ApiPropertyOptional({ example: 'Av. Blanco Galindo km 4, depósito 2' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  recojoDireccion?: string;

  @ApiPropertyOptional({ example: 'Camioneta 2345-ABC' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  recojoVehiculo?: string;

  @ApiPropertyOptional({ description: 'Usuario que va a recoger' })
  @IsOptional()
  @IsMongoId()
  recojoResponsableId?: string;
}

export class RecibirDonacionDto {
  @ApiProperty({ type: [LoteRecepcionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LoteRecepcionDto)
  lotes: LoteRecepcionDto[];

  @ApiPropertyOptional({ example: 120.5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  pesoKg?: number;

  @ApiPropertyOptional({ type: [RechazoDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RechazoDto)
  rechazos?: RechazoDto[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  archivos?: string[];
}

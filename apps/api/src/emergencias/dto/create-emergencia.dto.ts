import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EsTelefono } from '../../common/validacion';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { ESTADOS_EMERGENCIA, TIPOS_EMERGENCIA } from '../schemas/emergencia.schema';
import { GeoDto } from '../../common/dto/geo.dto';

export class AutoridadDto {
  @ApiPropertyOptional({ example: 'Juan Pérez' })
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional({ example: 'Director de Defensa Civil' })
  @IsOptional()
  @IsString()
  cargo?: string;

  @ApiPropertyOptional({ example: '72000000' })
  @IsOptional()
  @EsTelefono()
  telefono?: string;
}

export class CreateEmergenciaDto {
  @ApiProperty({ enum: TIPOS_EMERGENCIA, example: 'inundacion' })
  @IsEnum(TIPOS_EMERGENCIA, { message: 'tipo debe ser: inundacion, incendio, sequia, crisis u otra' })
  tipo: string;

  @ApiProperty({ example: 'Sacaba - Distrito 3' })
  @IsString()
  zona: string;

  @ApiProperty({ example: '2026-11-20' })
  @IsDateString({}, { message: 'fecha debe ser una fecha (AAAA-MM-DD)' })
  fecha: string;

  @ApiPropertyOptional({ example: 350 })
  @IsOptional()
  @IsInt()
  @Min(0)
  afectados?: number;

  @ApiPropertyOptional({ type: AutoridadDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => AutoridadDto)
  autoridad?: AutoridadDto;

  @ApiPropertyOptional({ enum: ESTADOS_EMERGENCIA, default: 'activa' })
  @IsOptional()
  @IsEnum(ESTADOS_EMERGENCIA)
  estado?: string;

  @ApiPropertyOptional({ type: GeoDto, description: 'Departamento y punto en el mapa de Bolivia' })
  @IsOptional()
  @ValidateNested()
  @Type(() => GeoDto)
  geo?: GeoDto;
}

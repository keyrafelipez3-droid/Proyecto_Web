import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { CONSERVACION, TIPOS_UBICACION } from '../schemas/ubicacion.schema';
import { GeoDto } from '../../common/dto/geo.dto';

export class CampanaDto {
  @ApiProperty({ example: 'Colecta Navidad Solidaria 2026' })
  @IsString()
  nombre: string;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  fechaInicio?: string;

  @ApiPropertyOptional({ example: '2026-12-20' })
  @IsOptional()
  @IsDateString()
  fechaFin?: string;

  @ApiPropertyOptional({ example: 2000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  metaKg?: number;
}

export class CreateUbicacionDto {
  @ApiProperty({ enum: TIPOS_UBICACION, example: 'bodega' })
  @IsEnum(TIPOS_UBICACION, { message: 'tipo debe ser: bodega, zona o acopio' })
  tipo: string;

  @ApiProperty({ example: 'Bodega Central' })
  @IsString()
  nombre: string;

  @ApiPropertyOptional({ example: 'Cercado' })
  @IsOptional()
  @IsString()
  zona?: string;

  @ApiPropertyOptional({ enum: CONSERVACION, default: 'ambiente' })
  @IsOptional()
  @IsEnum(CONSERVACION)
  conservacion?: string;

  @ApiPropertyOptional({ type: CampanaDto, description: 'Solo para tipo acopio' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CampanaDto)
  campana?: CampanaDto;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @ApiPropertyOptional({ type: GeoDto, description: 'Departamento y punto en el mapa de Bolivia' })
  @IsOptional()
  @ValidateNested()
  @Type(() => GeoDto)
  geo?: GeoDto;
}

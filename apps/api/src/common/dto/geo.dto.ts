import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { DEPARTAMENTOS_BO, LIMITES_BO } from '../geo';

export class GeoDto {
  @ApiPropertyOptional({ enum: DEPARTAMENTOS_BO, example: 'LP', description: 'Departamento de Bolivia' })
  @IsOptional()
  @IsIn(DEPARTAMENTOS_BO, { message: 'departamento debe ser uno de: LP, CB, SC, OR, PT, CH, TJ, BE, PA' })
  departamento?: string;

  @ApiPropertyOptional({ example: 'El Alto' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  municipio?: string;

  @ApiPropertyOptional({ example: -16.5, description: 'Latitud marcada en el mapa (dentro de Bolivia)' })
  @IsOptional()
  @IsNumber()
  @Min(LIMITES_BO.latMin, { message: 'El punto debe estar dentro de Bolivia' })
  @Max(LIMITES_BO.latMax, { message: 'El punto debe estar dentro de Bolivia' })
  lat?: number;

  @ApiPropertyOptional({ example: -68.15, description: 'Longitud marcada en el mapa (dentro de Bolivia)' })
  @IsOptional()
  @IsNumber()
  @Min(LIMITES_BO.lngMin, { message: 'El punto debe estar dentro de Bolivia' })
  @Max(LIMITES_BO.lngMax, { message: 'El punto debe estar dentro de Bolivia' })
  lng?: number;
}

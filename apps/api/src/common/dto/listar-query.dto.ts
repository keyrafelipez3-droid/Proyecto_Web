import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { DEPARTAMENTOS_BO, DepartamentoBo } from '../geo';

export class ListarQueryDto {
  @ApiPropertyOptional({ description: 'Texto a buscar' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({ description: 'Filtrar por activo', enum: ['true', 'false'] })
  @IsOptional()
  @IsIn(['true', 'false'])
  activo?: string;

  @ApiPropertyOptional({ description: 'Filtrar por estado' })
  @IsOptional()
  @IsString()
  estado?: string;

  @ApiPropertyOptional({ description: 'Campo por el que se ordena (por ejemplo nombre o fecha)' })
  @IsOptional()
  @IsString()
  orden?: string;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'desc' })
  @IsOptional()
  @IsIn(['asc', 'desc'])
  dir?: 'asc' | 'desc';

  @ApiPropertyOptional({ description: 'Filtrar por tipo' })
  @IsOptional()
  @IsString()
  tipo?: string;
}

export class ListarGeoQueryDto extends ListarQueryDto {
  @ApiPropertyOptional({ enum: DEPARTAMENTOS_BO, description: 'Filtrar por departamento de Bolivia' })
  @IsOptional()
  @IsIn(DEPARTAMENTOS_BO, { message: 'departamento debe ser uno de: LP, CB, SC, OR, PT, CH, TJ, BE, PA' })
  departamento?: DepartamentoBo;
}

export interface Pagina<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsMongoId, IsOptional, Max, Min } from 'class-validator';
import { TIPOS_MOVIMIENTO } from '../schemas/movimiento.schema';

export class ListarMovimientosDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  loteId?: string;

  @ApiPropertyOptional({ enum: TIPOS_MOVIMIENTO })
  @IsOptional()
  @IsEnum(TIPOS_MOVIMIENTO)
  tipo?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}

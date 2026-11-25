import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsMongoId, IsOptional, IsString, Max, Min } from 'class-validator';
import { ACCIONES_BITACORA } from '../schemas/bitacora.schema';

export class ListarBitacoraDto {
  @ApiPropertyOptional({ example: 'donantes' })
  @IsOptional()
  @IsString()
  tabla?: string;

  @ApiPropertyOptional({ enum: ACCIONES_BITACORA })
  @IsOptional()
  @IsEnum(ACCIONES_BITACORA)
  accion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  usuarioId?: string;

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

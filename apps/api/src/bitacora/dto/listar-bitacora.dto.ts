import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsMongoId, IsOptional, IsString, Matches, Max, Min } from 'class-validator';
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

  @ApiPropertyOptional({ description: 'Id del registro afectado' })
  @IsOptional()
  @IsMongoId()
  registroId?: string;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'desde debe ser AAAA-MM-DD' })
  desde?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'hasta debe ser AAAA-MM-DD' })
  hasta?: string;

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

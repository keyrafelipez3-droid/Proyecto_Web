import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateCategoriaDto {
  @ApiProperty({ example: 'Lácteos' })
  @IsString()
  nombre: string;

  @ApiPropertyOptional({ example: true, default: false })
  @IsOptional()
  @IsBoolean()
  requiereFrio?: boolean;

  @ApiPropertyOptional({ example: 2.5, description: 'kg de CO2e evitados por kg rescatado. Vacío = 2,5 (FAO, Food wastage footprint 2013).' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  factorCo2?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

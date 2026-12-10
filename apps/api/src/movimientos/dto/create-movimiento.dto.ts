import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsMongoId, IsNumber, IsString, ValidateIf } from 'class-validator';

// La salida se genera exclusivamente al registrar una entrega; no se permite duplicarla manualmente.
export const TIPOS_MOVIMIENTO_MANUAL = ['traslado', 'ajuste', 'merma'] as const;

export class CreateMovimientoDto {
  @ApiProperty({ description: 'Id del lote' })
  @IsMongoId({ message: 'loteId no es un id válido' })
  loteId: string;

  @ApiProperty({ enum: TIPOS_MOVIMIENTO_MANUAL, example: 'merma' })
  @IsEnum(TIPOS_MOVIMIENTO_MANUAL, {
    message: 'tipo debe ser: traslado, ajuste o merma (entrada y salida se crean desde recepción y entrega)',
  })
  tipo: string;

  @ApiPropertyOptional({
    example: 2,
    description: 'Positiva en merma; en ajuste puede ser negativa; en traslado se mueve el lote completo',
  })
  @ValidateIf((o) => o.tipo !== 'traslado')
  @IsNumber({}, { message: 'cantidad debe ser un número' })
  cantidad?: number;

  @ApiPropertyOptional({ description: 'Obligatorio en traslado' })
  @ValidateIf((o) => o.tipo === 'traslado')
  @IsMongoId({ message: 'ubicacionDestinoId es obligatorio en un traslado' })
  ubicacionDestinoId?: string;

  @ApiPropertyOptional({ example: 'Bolsas rotas por humedad', description: 'Obligatorio en ajuste y merma' })
  @ValidateIf((o) => o.tipo === 'ajuste' || o.tipo === 'merma')
  @IsString({ message: 'motivo es obligatorio en ajuste y merma' })
  motivo?: string;
}

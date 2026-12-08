import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsMongoId, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { CIERRES_RETIRO, ORIGENES_RETIRO } from '../schemas/retiro.schema';

export class BuscarRetiroDto {
  @ApiProperty({ description: 'Producto retirado' })
  @IsMongoId({ message: 'Elige el producto' })
  productoId: string;

  @ApiPropertyOptional({ example: 'L2611A', description: 'Lote del fabricante (vacío = todos los lotes del producto)' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  loteFabricante?: string;

  @ApiPropertyOptional({ example: '2027-01-15', description: 'Fecha de vencimiento impresa (vacío = todas)' })
  @IsOptional()
  @IsDateString()
  vencimiento?: string;
}

export class CrearRetiroDto extends BuscarRetiroDto {
  @ApiProperty({ example: 'Posible contaminación con Listeria (aviso del fabricante)' })
  @IsString()
  @MinLength(5, { message: 'Explica el motivo del retiro' })
  @MaxLength(500)
  motivo: string;

  @ApiProperty({ enum: ORIGENES_RETIRO, example: 'fabricante' })
  @IsEnum(ORIGENES_RETIRO, { message: 'origenAviso debe ser: fabricante, senasag, donante o interno' })
  origenAviso: string;

  @ApiPropertyOptional({ description: 'Comunicado del fabricante o de SENASAG (POST /api/archivos con tabla retiros)' })
  @IsOptional()
  @IsMongoId()
  documentoId?: string;
}

export class AvisoRetiroDto {
  @ApiPropertyOptional({ example: 'Avisado por teléfono a la responsable' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  nota?: string;
}

export class CerrarRetiroDto {
  @ApiProperty({ enum: CIERRES_RETIRO, description: 'merma = se da de baja lo retenido; liberado = falsa alarma, vuelve al inventario' })
  @IsEnum(CIERRES_RETIRO, { message: 'cierre debe ser merma o liberado' })
  cierre: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}

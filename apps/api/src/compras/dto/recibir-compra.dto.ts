import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsDateString, IsEnum, IsMongoId, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { TIPOS_FECHA } from '../../common/frio';

export class ItemRecibidoDto {
  @ApiProperty({ description: 'Producto incluido en la compra' })
  @IsMongoId()
  productoId: string;

  @ApiProperty({ description: 'Cantidad física recibida', example: 20 })
  @IsNumber()
  @Min(0.01)
  cantidad: number;

  @ApiProperty({ description: 'Ubicación de almacenamiento' })
  @IsMongoId()
  ubicacionId: string;

  @ApiPropertyOptional({ description: 'Fecha de vencimiento' })
  @IsOptional()
  @IsDateString()
  vencimiento?: string;

  @ApiPropertyOptional({ enum: TIPOS_FECHA, description: 'vencimiento = no se entrega pasada la fecha; consumo_preferente = se puede entregar si está en buen estado' })
  @IsOptional()
  @IsEnum(TIPOS_FECHA)
  tipoFecha?: string;

  @ApiPropertyOptional({ example: 'L2611A', description: 'Lote impreso por el fabricante (para retiros de producto)' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  loteFabricante?: string;

  @ApiPropertyOptional({ example: 4, description: 'Temperatura al recibir (°C); obligatoria si va a cámara fría o congelador' })
  @IsOptional()
  @IsNumber()
  @Min(-60)
  @Max(60)
  temperaturaRecepcion?: number;
}

export class RecibirCompraDto {
  @ApiProperty({ type: [ItemRecibidoDto], description: 'Distribución de los productos comprados en lotes de almacén' })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ItemRecibidoDto)
  items: ItemRecibidoDto[];

  @ApiPropertyOptional({ example: 'Llegó con 1 bolsa rota, se repuso' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}

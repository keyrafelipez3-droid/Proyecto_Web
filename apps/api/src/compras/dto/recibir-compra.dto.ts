import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsDateString, IsMongoId, IsNumber, IsOptional, Min, ValidateNested } from 'class-validator';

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
}

export class RecibirCompraDto {
  @ApiProperty({ type: [ItemRecibidoDto], description: 'Distribución de los productos comprados en lotes de almacén' })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ItemRecibidoDto)
  items: ItemRecibidoDto[];
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsMongoId,
  IsNumber,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import { ESTADOS_COMPRA } from '../schemas/compra.schema';

export class ItemCompraDto {
  @ApiProperty({ description: 'Id del producto' })
  @IsMongoId({ message: 'productoId no es un id válido' })
  productoId: string;

  @ApiProperty({ example: 50 })
  @IsNumber()
  @Min(0.01, { message: 'cantidad debe ser mayor a 0' })
  cantidad: number;

  @ApiProperty({ example: 8.5, description: 'Precio unitario en Bs' })
  @IsNumber()
  @Min(0)
  precioUnitario: number;
}

export class CreateCompraDto {
  @ApiProperty({ description: 'Id del proveedor' })
  @IsMongoId({ message: 'proveedorId no es un id válido' })
  proveedorId: string;

  @ApiProperty({ type: [ItemCompraDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'La compra debe tener al menos un item' })
  @ValidateNested({ each: true })
  @Type(() => ItemCompraDto)
  items: ItemCompraDto[];

  @ApiProperty({ example: '2026-11-24' })
  @IsDateString()
  fecha: string;

  @ApiPropertyOptional({ description: 'Id de la factura (POST /api/archivos)' })
  @IsOptional()
  @IsMongoId()
  facturaId?: string;

  @ApiPropertyOptional({ enum: ESTADOS_COMPRA, default: 'registrada' })
  @IsOptional()
  @IsEnum(ESTADOS_COMPRA)
  estado?: string;
}

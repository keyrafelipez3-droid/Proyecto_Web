import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsInt,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { EsTelefono } from '../../common/validacion';

export class ItemEntregaDto {
  @ApiProperty({ description: 'Id del producto a entregar' })
  @IsMongoId()
  productoId: string;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(0.01, { message: 'La cantidad debe ser mayor a 0' })
  cantidad: number;

  @ApiPropertyOptional({ description: 'Lote específico. Si no se indica, se usan los lotes que vencen primero.' })
  @IsOptional()
  @IsMongoId()
  loteId?: string;
}

export class ReceptorDto {
  @ApiProperty({ example: 'Hna. Rosa Choque' })
  @IsString()
  @MinLength(3, { message: 'Escribe el nombre de quien recibe' })
  nombre: string;

  @ApiPropertyOptional({ example: '4567890 CB' })
  @IsOptional()
  @IsString()
  ci?: string;

  @ApiPropertyOptional({ example: '71234567' })
  @IsOptional()
  @EsTelefono()
  telefono?: string;
}

export class CreateEntregaDto {
  @ApiProperty({ description: 'Id de la solicitud aprobada' })
  @IsMongoId({ message: 'solicitudId no es un id válido' })
  solicitudId: string;

  @ApiPropertyOptional({
    type: [ItemEntregaDto],
    description: 'Si no se envía, se entrega todo lo que falta de la solicitud (según stock)',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemEntregaDto)
  items?: ItemEntregaDto[];

  @ApiPropertyOptional({ example: '2026-11-26' })
  @IsOptional()
  @IsDateString()
  fecha?: string;

  @ApiProperty({ type: ReceptorDto })
  @ValidateNested()
  @Type(() => ReceptorDto)
  recibidoPor: ReceptorDto;

  @ApiPropertyOptional({ example: 45 })
  @IsOptional()
  @IsInt()
  @Min(0)
  personas?: number;

  @ApiPropertyOptional({ description: 'Foto del acta firmada (POST /api/archivos)' })
  @IsOptional()
  @IsMongoId()
  comprobanteId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}

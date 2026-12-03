import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsMongoId, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { PUNTOS_RECEPCION } from '../../donaciones/schemas/donacion.schema';

export class AnunciarDonacionDto {
  @ApiProperty({ enum: PUNTOS_RECEPCION, example: 'bodega' })
  @IsEnum(PUNTOS_RECEPCION, { message: 'Elige cómo llega la donación: bodega, recojo o acopio' })
  punto: string;

  @ApiProperty({ description: 'Id de la bodega o punto de acopio (GET /api/mi/donante/puntos)' })
  @IsMongoId({ message: 'Elige el lugar de entrega' })
  ubicacionId: string;

  @ApiProperty({ example: '2026-12-10' })
  @IsDateString({}, { message: 'La fecha no es válida' })
  fecha: string;

  @ApiPropertyOptional({ example: 20 })
  @IsOptional()
  @IsNumber({}, { message: 'El peso debe ser un número' })
  @Min(0, { message: 'El peso no puede ser negativo' })
  pesoKg?: number;

  @ApiProperty({ example: '2 cajas de arroz y 10 latas de atún' })
  @IsString()
  @IsNotEmpty({ message: 'Cuéntanos qué vas a donar' })
  @MaxLength(500, { message: 'Escribe como máximo 500 caracteres' })
  observaciones: string;
}

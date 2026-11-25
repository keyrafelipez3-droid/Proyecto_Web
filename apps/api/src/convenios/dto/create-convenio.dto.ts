import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { FRECUENCIAS } from '../schemas/convenio.schema';

export class ProductoConvenioDto {
  @ApiProperty({ description: 'Id del producto' })
  @IsMongoId({ message: 'productoId no es un id válido' })
  productoId: string;

  @ApiProperty({ example: 100 })
  @IsNumber()
  @Min(0)
  cantidad: number;
}

export class VigenciaDto {
  @ApiProperty({ example: '2026-11-01' })
  @IsDateString()
  desde: string;

  @ApiProperty({ example: '2027-10-31' })
  @IsDateString()
  hasta: string;
}

export class CreateConvenioDto {
  @ApiProperty({ description: 'Id del donante' })
  @IsMongoId({ message: 'donanteId no es un id válido' })
  donanteId: string;

  @ApiPropertyOptional({ type: [ProductoConvenioDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductoConvenioDto)
  productos?: ProductoConvenioDto[];

  @ApiProperty({ enum: FRECUENCIAS, example: 'mensual' })
  @IsEnum(FRECUENCIAS, { message: 'frecuencia debe ser: semanal, quincenal, mensual o eventual' })
  frecuencia: string;

  @ApiProperty({ type: VigenciaDto })
  @ValidateNested()
  @Type(() => VigenciaDto)
  vigencia: VigenciaDto;

  @ApiPropertyOptional({ example: 'Entrega en bodega central los primeros lunes de cada mes' })
  @IsOptional()
  @IsString()
  condiciones?: string;

  @ApiPropertyOptional({ description: 'Id del PDF firmado (POST /api/archivos)' })
  @IsOptional()
  @IsMongoId()
  archivoId?: string;
}

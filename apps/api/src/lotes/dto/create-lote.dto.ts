import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsMongoId, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { TIPOS_FECHA } from '../../common/frio';
import { ORIGENES_LOTE } from '../schemas/lote.schema';

export class OrigenLoteDto {
  @ApiProperty({ enum: ORIGENES_LOTE, example: 'donacion' })
  @IsEnum(ORIGENES_LOTE, { message: 'origen.tipo debe ser donacion o compra' })
  tipo: string;

  @ApiProperty({ description: 'Id de la donación o compra' })
  @IsMongoId()
  id: string;
}

export class CreateLoteDto {
  @ApiProperty({ type: OrigenLoteDto })
  @ValidateNested()
  @Type(() => OrigenLoteDto)
  origen: OrigenLoteDto;

  @ApiProperty({ description: 'Id del producto' })
  @IsMongoId()
  productoId: string;

  @ApiProperty({ description: 'Id de la ubicación' })
  @IsMongoId()
  ubicacionId: string;

  @ApiProperty({ example: 50 })
  @IsNumber()
  @Min(0.01, { message: 'cantidad debe ser mayor a 0' })
  cantidad: number;

  @ApiPropertyOptional({ example: '2027-06-30' })
  @IsOptional()
  @IsDateString()
  vencimiento?: string;

  @ApiPropertyOptional({ enum: TIPOS_FECHA, default: 'vencimiento', description: 'vencimiento = fecha de seguridad; consumo_preferente = fecha de calidad' })
  @IsOptional()
  @IsEnum(TIPOS_FECHA, { message: 'tipoFecha debe ser vencimiento o consumo_preferente' })
  tipoFecha?: string;

  @ApiPropertyOptional({ example: 'L2611A', description: 'Lote del fabricante impreso en el envase (para retiros)' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  loteFabricante?: string;

  @ApiPropertyOptional({ example: 4, description: 'Temperatura al recibir (°C). Obligatoria si se guarda refrigerado o congelado.' })
  @IsOptional()
  @IsNumber()
  @Min(-60)
  @Max(60)
  temperaturaRecepcion?: number;
}

export class EditarLoteDto {
  @ApiPropertyOptional({ example: '2027-06-30' })
  @IsOptional()
  @IsDateString()
  vencimiento?: string;

  @ApiPropertyOptional({ enum: TIPOS_FECHA })
  @IsOptional()
  @IsEnum(TIPOS_FECHA)
  tipoFecha?: string;

  @ApiPropertyOptional({ example: 'L2611A' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  loteFabricante?: string;
}

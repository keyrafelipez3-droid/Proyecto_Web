import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsMongoId, IsNumber, IsOptional, Min, ValidateNested } from 'class-validator';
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
}

/** Al editar un lote solo se puede cambiar el vencimiento (la cantidad y ubicación cambian con movimientos). */
export class EditarLoteDto {
  @ApiPropertyOptional({ example: '2027-06-30' })
  @IsOptional()
  @IsDateString()
  vencimiento?: string;
}

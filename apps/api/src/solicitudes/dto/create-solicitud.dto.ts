import { ApiProperty, ApiPropertyOptional, PartialType, PickType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PRIORIDADES } from '../schemas/solicitud.schema';

export class ProductoSolicitadoDto {
  @ApiProperty({ description: 'Id del producto' })
  @IsMongoId({ message: 'productoId no es un id válido' })
  productoId: string;

  @ApiProperty({ example: 20 })
  @IsNumber()
  @Min(0.01, { message: 'La cantidad debe ser mayor a 0' })
  cantidad: number;
}

export class CreateSolicitudDto {
  @ApiPropertyOptional({ description: 'Organización verificada que pide (o emergenciaId)' })
  @IsOptional()
  @IsMongoId()
  organizacionId?: string;

  @ApiPropertyOptional({ description: 'Emergencia activa que pide (o organizacionId)' })
  @IsOptional()
  @IsMongoId()
  emergenciaId?: string;

  @ApiProperty({ type: [ProductoSolicitadoDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'La solicitud debe pedir al menos un producto' })
  @ValidateNested({ each: true })
  @Type(() => ProductoSolicitadoDto)
  productos: ProductoSolicitadoDto[];

  @ApiPropertyOptional({ enum: PRIORIDADES, default: 'media' })
  @IsOptional()
  @IsEnum(PRIORIDADES)
  prioridad?: string;

  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @IsDateString()
  fechaRequerida?: string;

  @ApiPropertyOptional({ example: 'Para el almuerzo de 45 adultos mayores' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  observaciones?: string;
}

/** Al editar no se cambia quién pide: solo productos, prioridad, fecha y observaciones. */
export class UpdateSolicitudDto extends PartialType(
  PickType(CreateSolicitudDto, ['productos', 'prioridad', 'fechaRequerida', 'observaciones'] as const),
) {}

export class RechazarSolicitudDto {
  @ApiProperty({ example: 'No hay stock de leche esta semana' })
  @IsString()
  @MinLength(5, { message: 'Explica el motivo del rechazo (al menos 5 caracteres)' })
  motivo: string;
}

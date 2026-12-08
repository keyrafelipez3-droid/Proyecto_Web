import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsMongoId, IsNumber, IsOptional, IsString, Max, Min, ValidateIf } from 'class-validator';
import { UNIDADES } from '../schemas/producto.schema';

export class CreateProductoDto {
  @ApiProperty({ example: 'Arroz grano de oro' })
  @IsString()
  nombre: string;

  @ApiProperty({ description: 'Id de la categoría' })
  @IsMongoId({ message: 'categoriaId no es un id válido' })
  categoriaId: string;

  @ApiProperty({ enum: UNIDADES, example: 'kg' })
  @IsEnum(UNIDADES, { message: 'unidad debe ser: kg, l, unidad o paquete' })
  unidad: string;

  @ApiPropertyOptional({ example: 0.4, description: 'Peso de una unidad, paquete o litro en kg. Obligatorio si la unidad es "unidad" o "paquete".' })
  @ValidateIf((o) => o.pesoKg !== undefined || o.unidad === 'unidad' || o.unidad === 'paquete')
  @IsNumber({}, { message: 'Indica cuánto pesa una unidad o paquete (kg): sin ese dato no se pueden contar los kilos entregados' })
  @Min(0.001, { message: 'El peso por unidad debe ser mayor a 0' })
  @Max(5000)
  pesoKg?: number;

  @ApiPropertyOptional({ example: 8.5, description: 'Valor referencial en Bs por unidad de medida (para la constancia de donación)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1000000)
  valorBs?: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

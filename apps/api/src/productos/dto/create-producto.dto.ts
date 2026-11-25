import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsMongoId, IsOptional, IsString } from 'class-validator';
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

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

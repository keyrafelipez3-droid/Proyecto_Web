import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsEnum, IsMongoId, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { TIPOS_CONSTANCIA } from '../schemas/constancia.schema';

export class ValorProductoDto {
  @ApiProperty()
  @IsMongoId()
  productoId: string;

  @ApiProperty({ example: 8.5, description: 'Valor en Bs por unidad de medida' })
  @IsNumber()
  @Min(0.01, { message: 'El valor por unidad debe ser mayor a 0' })
  @Max(1000000)
  valorUnitario: number;
}

export class EmitirConstanciaDto {
  @ApiProperty({ enum: TIPOS_CONSTANCIA, description: 'especie = donación de alimentos; dinero = aporte' })
  @IsEnum(TIPOS_CONSTANCIA, { message: 'tipo debe ser especie o dinero' })
  tipo: string;

  @ApiProperty({ description: 'Id de la donación (especie) o del aporte (dinero)' })
  @IsMongoId()
  origenId: string;

  @ApiPropertyOptional({ type: [ValorProductoDto], description: 'Valores por producto si el catálogo no los tiene o el donante dio otro (factura)' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ValorProductoDto)
  valores?: ValorProductoDto[];
}

export class AnularConstanciaDto {
  @ApiProperty({ example: 'Se emitió con el NIT equivocado' })
  @IsString()
  @MinLength(5)
  @MaxLength(300)
  motivo: string;
}

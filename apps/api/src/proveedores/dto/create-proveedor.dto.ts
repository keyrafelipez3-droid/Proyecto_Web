import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsMongoId, IsOptional, IsString, ValidateNested } from 'class-validator';
import { ContactoDto } from '../../common/dto/contacto.dto';

export class CreateProveedorDto {
  @ApiProperty({ example: 'Distribuidora Valle Alto' })
  @IsString()
  nombre: string;

  @ApiPropertyOptional({ example: '4455667018' })
  @IsOptional()
  @IsString()
  nit?: string;

  @ApiPropertyOptional({ type: ContactoDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContactoDto)
  contacto?: ContactoDto;

  @ApiPropertyOptional({ type: [String], description: 'Ids de productos que ofrece' })
  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  productos?: string[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

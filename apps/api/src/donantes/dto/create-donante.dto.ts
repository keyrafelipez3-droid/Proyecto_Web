import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsEnum, IsMongoId, IsOptional, IsString, ValidateNested } from 'class-validator';
import { TIPOS_DONANTE } from '../schemas/donante.schema';
import { ContactoDto } from '../../common/dto/contacto.dto';

export class CreateDonanteDto {
  @ApiProperty({ enum: TIPOS_DONANTE, example: 'empresa' })
  @IsEnum(TIPOS_DONANTE, { message: 'tipo debe ser: empresa, institucion o persona' })
  tipo: string;

  @ApiProperty({ example: 'Supermercado El Ahorro S.R.L.' })
  @IsString()
  nombre: string;

  @ApiPropertyOptional({ example: '1020304025', description: 'NIT (empresa/institución) o CI (persona)' })
  @IsOptional()
  @IsString()
  nitCi?: string;

  @ApiPropertyOptional({ type: ContactoDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContactoDto)
  contacto?: ContactoDto;

  @ApiPropertyOptional({ example: 'Av. América #123, Cochabamba' })
  @IsOptional()
  @IsString()
  direccion?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  usuarioId?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}

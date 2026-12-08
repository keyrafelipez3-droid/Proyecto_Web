import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EsTelefono } from '../../common/validacion';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsMongoId, IsOptional, IsString, MaxLength, Min, ValidateNested } from 'class-validator';
import { ESTADOS_ORGANIZACION, TIPOS_ORGANIZACION } from '../schemas/organizacion.schema';
import { GeoDto } from '../../common/dto/geo.dto';

export class ResponsableDto {
  @ApiPropertyOptional({ example: 'Hna. Rosa Choque' })
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional({ example: '71234567' })
  @IsOptional()
  @EsTelefono()
  telefono?: string;
}

export class CreateOrganizacionDto {
  @ApiProperty({ example: 'Hogar San José' })
  @IsString()
  nombre: string;

  @ApiProperty({ enum: TIPOS_ORGANIZACION, example: 'hogar' })
  @IsEnum(TIPOS_ORGANIZACION, { message: 'tipo debe ser: hogar, asilo, comedor, acogida u otro' })
  tipo: string;

  @ApiPropertyOptional({ example: 'Zona Sur' })
  @IsOptional()
  @IsString()
  zona?: string;

  @ApiPropertyOptional({ type: ResponsableDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ResponsableDto)
  responsable?: ResponsableDto;

  @ApiPropertyOptional({ example: 45 })
  @IsOptional()
  @IsInt()
  @Min(0)
  personasAtendidas?: number;

  @ApiPropertyOptional({ enum: ESTADOS_ORGANIZACION, default: 'pendiente' })
  @IsOptional()
  @IsEnum(ESTADOS_ORGANIZACION)
  estado?: string;

  @ApiPropertyOptional({ description: 'Usuario con el que entra a la app' })
  @IsOptional()
  @IsMongoId()
  usuarioId?: string;

  @ApiPropertyOptional({ description: 'Respaldo de la verificación: personería, acta o foto (POST /api/archivos)' })
  @IsOptional()
  @IsMongoId()
  documentoId?: string;

  @ApiPropertyOptional({ type: GeoDto, description: 'Departamento y punto en el mapa de Bolivia' })
  @IsOptional()
  @ValidateNested()
  @Type(() => GeoDto)
  geo?: GeoDto;

  @ApiPropertyOptional({ example: '2027-12-31', description: 'Hasta cuándo vale la personería o el acuerdo con el BAB' })
  @IsOptional()
  @IsDateString()
  documentoVence?: string;

  @ApiPropertyOptional({ example: 'María Quispe', description: 'Persona capacitada en manipulación de alimentos' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  capacitadoNombre?: string;

  @ApiPropertyOptional({ example: 'Manipulación de alimentos (SENASAG / municipio)' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  capacitadoCurso?: string;

  @ApiPropertyOptional({ example: '2027-06-30' })
  @IsOptional()
  @IsDateString()
  capacitadoVence?: string;
}

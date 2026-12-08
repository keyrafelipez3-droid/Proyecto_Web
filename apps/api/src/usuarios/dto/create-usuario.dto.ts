import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { Equals, IsEmail, IsEnum, IsMongoId, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateNested } from 'class-validator';
import { ESTADOS_USUARIO } from '../schemas/usuario.schema';
import { GeoDto } from '../../common/dto/geo.dto';

export const REGLA_CLAVE = /^(?=.*[A-Za-zÁÉÍÓÚáéíóúÑñ])(?=.*\d).{8,72}$/;
export const MENSAJE_CLAVE = 'La contraseña debe tener al menos 8 caracteres, con letras y números';

export class CreateUsuarioDto {
  @ApiProperty({ example: 'Ana Mamani' })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nombre: string;

  @ApiProperty({ example: 'ana@bab.bo' })
  @IsEmail({}, { message: 'El email no es válido' })
  email: string;

  @ApiProperty({ example: 'Clave2026', minLength: 8 })
  @IsString()
  @Matches(REGLA_CLAVE, { message: MENSAJE_CLAVE })
  password: string;

  @ApiProperty({ description: 'Id del rol (GET /api/roles)' })
  @IsMongoId({ message: 'rolId no es un id válido' })
  rolId: string;

  @ApiPropertyOptional({ enum: ESTADOS_USUARIO, default: 'activo' })
  @IsOptional()
  @IsEnum(ESTADOS_USUARIO)
  estado?: string;

  @ApiPropertyOptional({ type: GeoDto, description: 'Departamento y punto en el mapa de Bolivia' })
  @IsOptional()
  @ValidateNested()
  @Type(() => GeoDto)
  geo?: GeoDto;
}

export class UpdateUsuarioDto extends PartialType(CreateUsuarioDto) {}

export class RegistroDto extends OmitType(CreateUsuarioDto, ['rolId', 'estado'] as const) {
  @ApiProperty({ enum: ['donante', 'organizacion'] })
  @IsEnum(['donante', 'organizacion'], { message: 'Solo donantes u organizaciones pueden registrarse' })
  rol: 'donante' | 'organizacion';

  @ApiProperty({ example: true, description: 'Debe ser true: acepta el aviso de privacidad' })
  @Equals(true, { message: 'Debes aceptar el aviso de privacidad para registrarte' })
  aceptaPrivacidad: boolean;

  @ApiProperty({ example: true, description: 'Debe ser true: acepta los términos y condiciones vigentes' })
  @Equals(true, { message: 'Debes aceptar los términos y condiciones para registrarte' })
  aceptaTerminos: boolean;
}

export class AceptarTerminosDto {
  @ApiProperty({ example: '2026-12-07', description: 'Versión de los términos que la persona leyó' })
  @IsString()
  version: string;
}

export class CambiarClaveDto {
  @ApiProperty()
  @IsString()
  @MinLength(1, { message: 'Escribe tu contraseña actual' })
  actual: string;

  @ApiProperty({ example: 'NuevaClave2026' })
  @IsString()
  @Matches(REGLA_CLAVE, { message: MENSAJE_CLAVE })
  nueva: string;
}

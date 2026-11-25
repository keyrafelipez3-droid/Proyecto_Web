import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsMongoId, IsOptional, IsString, MinLength } from 'class-validator';
import { ESTADOS_USUARIO } from '../schemas/usuario.schema';

export class CreateUsuarioDto {
  @ApiProperty({ example: 'Ana Mamani' })
  @IsString()
  @MinLength(2)
  nombre: string;

  @ApiProperty({ example: 'ana@bab.bo' })
  @IsEmail({}, { message: 'El email no es válido' })
  email: string;

  @ApiProperty({ example: 'Clave123!', minLength: 6 })
  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password: string;

  @ApiProperty({ description: 'Id del rol (GET /api/roles)' })
  @IsMongoId({ message: 'rolId no es un id válido' })
  rolId: string;

  @ApiPropertyOptional({ enum: ESTADOS_USUARIO, default: 'activo' })
  @IsOptional()
  @IsEnum(ESTADOS_USUARIO)
  estado?: string;
}

export class UpdateUsuarioDto extends PartialType(CreateUsuarioDto) {}

/** Registro público: donantes y organizaciones crean su cuenta y quedan pendiente. */
export class RegistroDto extends OmitType(CreateUsuarioDto, ['rolId', 'estado'] as const) {
  @ApiProperty({ enum: ['donante', 'organizacion'] })
  @IsEnum(['donante', 'organizacion'], { message: 'Solo donantes u organizaciones pueden registrarse' })
  rol: 'donante' | 'organizacion';
}

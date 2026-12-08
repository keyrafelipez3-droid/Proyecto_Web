import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { MENSAJE_CLAVE, REGLA_CLAVE } from '../../usuarios/dto/create-usuario.dto';

export class LoginDto {
  @ApiProperty({ example: 'admin@bab.bo' })
  @IsEmail({}, { message: 'El email no es válido' })
  email: string;

  @ApiProperty({ example: 'Admin123!' })
  @IsString()
  @MinLength(1)
  password: string;

  @ApiPropertyOptional({ example: '123456', description: 'Código de 6 dígitos de la aplicación de autenticación (si la cuenta tiene verificación en dos pasos)' })
  @IsOptional()
  @Matches(/^\s*\d{3}\s?\d{3}\s*$/, { message: 'El código tiene 6 dígitos' })
  codigo?: string;
}

export class OlvideDto {
  @ApiProperty({ example: 'persona@correo.com' })
  @IsEmail({}, { message: 'El email no es válido' })
  email: string;
}

export class RestablecerDto {
  @ApiProperty({ description: 'El código del enlace que llegó por correo' })
  @IsString()
  @Matches(/^[a-f0-9]{64}$/, { message: 'El enlace no es válido o está incompleto' })
  token: string;

  @ApiProperty({ example: 'NuevaClave2026' })
  @IsString()
  @Matches(REGLA_CLAVE, { message: MENSAJE_CLAVE })
  nueva: string;
}

export class CodigoDto {
  @ApiProperty({ example: '123456' })
  @Matches(/^\s*\d{3}\s?\d{3}\s*$/, { message: 'El código tiene 6 dígitos' })
  codigo: string;
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import { EsTelefono } from '../validacion';
import { IsEmail, IsOptional, IsString } from 'class-validator';

/** Sub-objeto { nombre, telefono, email } usado por donantes y proveedores. */
export class ContactoDto {
  @ApiPropertyOptional({ example: 'María Quispe' })
  @IsOptional()
  @IsString()
  nombre?: string;

  @ApiPropertyOptional({ example: '70012345' })
  @IsOptional()
  @EsTelefono()
  telefono?: string;

  @ApiPropertyOptional({ example: 'contacto@empresa.bo' })
  @IsOptional()
  @IsEmail({}, { message: 'El email del contacto no es válido' })
  email?: string;
}

import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { Equals, IsEmail, IsUrl, ValidateIf, IsEnum, IsMongoId, IsOptional, IsString, Length, Matches, MaxLength, MinLength, ValidateNested } from 'class-validator';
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
  @ApiProperty({ example: '2026-12-08', description: 'Versión de los términos que la persona leyó' })
  @IsString()
  version: string;

  @ApiProperty({ example: 'María Quispe Mamani', description: 'Nombre completo de quien firma' })
  @IsString()
  @Length(5, 120, { message: 'Escribe tu nombre completo (5 a 120 letras)' })
  nombreFirma: string;

  @ApiPropertyOptional({ example: '1234567 CB', description: 'Carnet de identidad (opcional)' })
  @IsOptional()
  @IsString()
  @Matches(/^[0-9A-Za-z\- ]{4,20}$/, { message: 'El carnet solo puede tener números, letras y guiones' })
  documento?: string;

  @ApiProperty({ description: 'Firma dibujada como imagen PNG en data URL (máx. 300 KB)' })
  @IsString()
  @MaxLength(400_000, { message: 'La firma es demasiado grande' })
  @Matches(/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/, { message: 'Dibuja tu firma antes de continuar' })
  firma: string;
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

export class FotoPerfilDto {
  @ApiProperty({ example: 'https://res.cloudinary.com/demo/image/upload/bab/usuarios/foto.jpg', description: 'Enlace https de la imagen. Vacío quita la foto.' })
  @IsString()
  @MaxLength(600, { message: 'El enlace de la foto es demasiado largo (máximo 600 caracteres)' })
  @ValidateIf((o: FotoPerfilDto) => o.foto !== '')
  @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'La foto debe ser un enlace que empiece con https://' })
  foto: string;
}

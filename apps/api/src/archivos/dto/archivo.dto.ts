import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsMongoId, IsOptional } from 'class-validator';
import { TABLAS_ARCHIVO } from '../archivos.reglas';

export class AsociarArchivoDto {
  @ApiProperty({ description: 'Id del registro al que pertenece el archivo' })
  @IsMongoId({ message: 'registroId no es un id válido' })
  registroId: string;

  @ApiPropertyOptional({ example: 'aportes', enum: TABLAS_ARCHIVO })
  @IsOptional()
  @IsIn(TABLAS_ARCHIVO as unknown as string[], { message: `tabla debe ser: ${TABLAS_ARCHIVO.join(', ')}` })
  tabla?: string;
}

export class SubirArchivoDto {
  @ApiProperty({ type: 'string', format: 'binary', description: 'pdf, docx, xlsx, jpg, png (10 MB) o mp4 (100 MB)' })
  archivo: unknown;

  @ApiProperty({ example: 'aportes', enum: TABLAS_ARCHIVO, description: 'Tabla a la que pertenece' })
  tabla: string;

  @ApiPropertyOptional({ description: 'Id del registro, si ya existe' })
  registroId?: string;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsMongoId, IsOptional, IsString } from 'class-validator';

export class AsociarArchivoDto {
  @ApiProperty({ description: 'Id del registro al que pertenece el archivo' })
  @IsMongoId({ message: 'registroId no es un id válido' })
  registroId: string;

  @ApiPropertyOptional({ example: 'aportes' })
  @IsOptional()
  @IsString()
  tabla?: string;
}

/** Solo para documentar el formulario multipart en Swagger. */
export class SubirArchivoDto {
  @ApiProperty({ type: 'string', format: 'binary', description: 'pdf, docx, xlsx, jpg, png (10 MB) o mp4 (100 MB)' })
  archivo: unknown;

  @ApiProperty({ example: 'aportes', description: 'Tabla a la que pertenece' })
  tabla: string;

  @ApiPropertyOptional({ description: 'Id del registro, si ya existe' })
  registroId?: string;
}

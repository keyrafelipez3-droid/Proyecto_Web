import {
  IsIn,
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

export class CreateCertificadoDto {
  @ApiProperty({
    enum: ['voluntariado', 'donacion'],
  })
  @IsIn(['voluntariado', 'donacion'])
  tipo!: 'voluntariado' | 'donacion';

  @ApiProperty({
    description: 'ID del voluntario o donante',
  })
  @IsMongoId()
  beneficiarioId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descripcion?: string;
}
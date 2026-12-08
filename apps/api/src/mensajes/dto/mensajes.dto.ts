import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsMongoId, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { TEMAS_MENSAJE } from '../schemas/conversacion.schema';

export class CrearConversacionDto {
  @ApiProperty({ enum: TEMAS_MENSAJE })
  @IsIn(TEMAS_MENSAJE as unknown as string[], { message: `El tema debe ser uno de: ${TEMAS_MENSAJE.join(', ')}` })
  tema: string;

  @ApiProperty({ example: 'Llegó arroz con el empaque roto' })
  @IsString()
  @MinLength(3, { message: 'Escribe un asunto de al menos 3 letras' })
  @MaxLength(120, { message: 'El asunto puede tener hasta 120 caracteres' })
  asunto: string;

  @ApiProperty()
  @IsString()
  @MinLength(2, { message: 'Escribe tu mensaje' })
  @MaxLength(2000, { message: 'El mensaje puede tener hasta 2000 caracteres' })
  texto: string;

  @ApiPropertyOptional({ description: 'Solo el Banco: persona a la que se escribe' })
  @IsOptional()
  @IsMongoId({ message: 'La persona elegida no es válida' })
  personaId?: string;
}

export class ResponderDto {
  @ApiProperty()
  @IsString()
  @MinLength(1, { message: 'Escribe tu mensaje' })
  @MaxLength(2000, { message: 'El mensaje puede tener hasta 2000 caracteres' })
  texto: string;
}

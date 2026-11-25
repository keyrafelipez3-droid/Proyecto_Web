import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

export class UpdateRolDto {
  @ApiProperty({ example: ['donantes:leer', 'donantes:escribir'] })
  @IsArray()
  @IsString({ each: true })
  permisos: string[];
}

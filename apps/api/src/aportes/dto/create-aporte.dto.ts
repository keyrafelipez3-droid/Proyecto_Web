import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsMongoId, IsNumber, IsOptional, Min } from 'class-validator';
import { FORMAS_PAGO } from '../schemas/aporte.schema';

export class CreateAporteDto {
  @ApiProperty({ description: 'Id del donante' })
  @IsMongoId({ message: 'donanteId no es un id válido' })
  donanteId: string;

  @ApiProperty({ example: 1500, description: 'Monto en bolivianos (Bs)' })
  @IsNumber({}, { message: 'monto debe ser un número' })
  @Min(0.01, { message: 'monto debe ser mayor a cero' })
  monto: number;

  @ApiProperty({ example: '2026-11-24' })
  @IsDateString()
  fecha: string;

  @ApiProperty({ enum: FORMAS_PAGO, example: 'transferencia' })
  @IsEnum(FORMAS_PAGO, { message: 'formaPago debe ser: efectivo, transferencia, qr o cheque' })
  formaPago: string;

  @ApiPropertyOptional({ description: 'Id del comprobante (POST /api/archivos)' })
  @IsOptional()
  @IsMongoId()
  comprobanteId?: string;
}

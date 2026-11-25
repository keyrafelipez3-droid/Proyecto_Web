import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';

const MB = 1024 * 1024;
export const MAX_GENERAL = 10 * MB;
export const MAX_VIDEO = 100 * MB;

/** Formatos permitidos (Tabla 3 del proyecto): extensión → tipo y MIME aceptados. */
export const FORMATOS: Record<string, { tipo: string; mimes: string[] }> = {
  pdf: { tipo: 'documento', mimes: ['application/pdf'] },
  docx: {
    tipo: 'documento',
    mimes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  },
  xlsx: {
    tipo: 'planilla',
    mimes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  },
  jpg: { tipo: 'imagen', mimes: ['image/jpeg'] },
  jpeg: { tipo: 'imagen', mimes: ['image/jpeg'] },
  png: { tipo: 'imagen', mimes: ['image/png'] },
  mp4: { tipo: 'video', mimes: ['video/mp4'] },
};

/** Revisa extensión, tipo MIME y tamaño. Lanza un error con mensaje claro si algo no cumple. */
export function validarArchivo(nombre: string, mime: string, tamano: number) {
  const ext = (nombre.split('.').pop() || '').toLowerCase();
  const regla = FORMATOS[ext];
  if (!regla) {
    throw new BadRequestException(
      `Formato .${ext} no permitido. Solo se aceptan: pdf, docx, xlsx, jpg, png y mp4`,
    );
  }
  // application/octet-stream lo mandan algunos clientes (curl, móviles): se acepta si la extensión es válida.
  if (mime && mime !== 'application/octet-stream' && !regla.mimes.includes(mime)) {
    throw new BadRequestException(`El contenido (${mime}) no coincide con la extensión .${ext}`);
  }
  const max = regla.tipo === 'video' ? MAX_VIDEO : MAX_GENERAL;
  if (tamano > max) {
    throw new PayloadTooLargeException(
      `El archivo pesa ${(tamano / MB).toFixed(1)} MB y el máximo para ${regla.tipo} es ${max / MB} MB`,
    );
  }
  if (tamano === 0) throw new BadRequestException('El archivo está vacío');
  return { formato: ext === 'jpeg' ? 'jpg' : ext, tipo: regla.tipo };
}

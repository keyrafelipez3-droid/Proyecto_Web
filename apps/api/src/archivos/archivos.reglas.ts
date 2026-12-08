import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';

const MB = 1024 * 1024;
export const MAX_GENERAL = 10 * MB;
export const MAX_VIDEO = 100 * MB;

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

// Tablas a las que se puede adjuntar un archivo. "tabla" llega del cliente y se usa como carpeta:
// sin esta lista, un valor como "../../dist" escribiría fuera de uploads/ (path traversal).
export const TABLAS_ARCHIVO = ['aportes', 'compras', 'convenios', 'donaciones', 'organizaciones', 'entregas', 'retiros', 'visitas', 'usuarios'] as const;

export function validarTabla(tabla: string | undefined): string {
  if (!tabla) throw new BadRequestException('Falta el campo "tabla" (por ejemplo: aportes)');
  if (!(TABLAS_ARCHIVO as readonly string[]).includes(tabla)) {
    throw new BadRequestException(`La tabla "${tabla}" no acepta archivos. Usa: ${TABLAS_ARCHIVO.join(', ')}`);
  }
  return tabla;
}

const empiezaCon = (b: Buffer, firma: number[], desde = 0) =>
  b.length >= desde + firma.length && firma.every((x, i) => b[desde + i] === x);

// Revisa los primeros bytes (firma) para que un archivo no pueda disfrazarse cambiando la extensión.
export function validarContenido(formato: string, b: Buffer) {
  const ok =
    formato === 'pdf' ? empiezaCon(b, [0x25, 0x50, 0x44, 0x46]) // %PDF
    : formato === 'png' ? empiezaCon(b, [0x89, 0x50, 0x4e, 0x47])
    : formato === 'jpg' ? empiezaCon(b, [0xff, 0xd8, 0xff])
    : formato === 'docx' || formato === 'xlsx' ? empiezaCon(b, [0x50, 0x4b, 0x03, 0x04]) // ZIP
    : formato === 'mp4' ? empiezaCon(b, [0x66, 0x74, 0x79, 0x70], 4) // ....ftyp
    : false;
  if (!ok) throw new BadRequestException(`El contenido del archivo no es un .${formato} válido`);
}

export function validarArchivo(nombre: string, mime: string, tamano: number) {
  const ext = (nombre.split('.').pop() || '').toLowerCase();
  const regla = FORMATOS[ext];
  if (!regla) {
    throw new BadRequestException(
      `Formato .${ext} no permitido. Solo se aceptan: pdf, docx, xlsx, jpg, png y mp4`,
    );
  }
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

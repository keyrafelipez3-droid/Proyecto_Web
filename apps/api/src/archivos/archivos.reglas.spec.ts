import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { MAX_GENERAL, MAX_VIDEO, validarArchivo, validarContenido, validarTabla } from './archivos.reglas';

describe('validarArchivo', () => {
  it('acepta una foto jpg y la clasifica como imagen', () => {
    expect(validarArchivo('recepcion.JPEG', 'image/jpeg', 2048)).toEqual({ formato: 'jpg', tipo: 'imagen' });
  });

  it('acepta una planilla de Excel', () => {
    const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    expect(validarArchivo('pesaje.xlsx', mime, 5000)).toEqual({ formato: 'xlsx', tipo: 'planilla' });
  });

  it('acepta un video de hasta 100 MB', () => {
    expect(validarArchivo('descarga.mp4', 'video/mp4', MAX_VIDEO)).toEqual({ formato: 'mp4', tipo: 'video' });
  });

  it('rechaza un ejecutable', () => {
    expect(() => validarArchivo('programa.exe', 'application/octet-stream', 100)).toThrow(BadRequestException);
  });

  it('rechaza un archivo cuyo contenido no coincide con la extensión', () => {
    expect(() => validarArchivo('foto.png', 'application/pdf', 100)).toThrow(BadRequestException);
  });

  it('rechaza un PDF de más de 10 MB', () => {
    expect(() => validarArchivo('acta.pdf', 'application/pdf', MAX_GENERAL + 1)).toThrow(PayloadTooLargeException);
  });

  it('rechaza un archivo vacío', () => {
    expect(() => validarArchivo('acta.pdf', 'application/pdf', 0)).toThrow(BadRequestException);
  });
});

describe('validarTabla', () => {
  it('acepta las tablas que tienen archivos', () => {
    expect(validarTabla('donaciones')).toBe('donaciones');
    expect(validarTabla('entregas')).toBe('entregas');
  });

  it('rechaza una ruta que intenta salir de la carpeta uploads', () => {
    expect(() => validarTabla('../../dist')).toThrow(BadRequestException);
  });

  it('rechaza una tabla que no existe o vacía', () => {
    expect(() => validarTabla('usuarios')).toThrow(BadRequestException);
    expect(() => validarTabla(undefined)).toThrow(BadRequestException);
  });
});

describe('validarContenido', () => {
  it('acepta un PDF y un PNG reales', () => {
    expect(() => validarContenido('pdf', Buffer.from('%PDF-1.4'))).not.toThrow();
    expect(() => validarContenido('png', Buffer.from('89504e470d0a1a0a', 'hex'))).not.toThrow();
  });

  it('acepta un mp4 (firma ftyp en el byte 4)', () => {
    expect(() => validarContenido('mp4', Buffer.from('0000001866747970', 'hex'))).not.toThrow();
  });

  it('rechaza un ejecutable renombrado a .pdf', () => {
    expect(() => validarContenido('pdf', Buffer.from('MZ\x90\x00'))).toThrow(BadRequestException);
  });

  it('rechaza un texto renombrado a .xlsx', () => {
    expect(() => validarContenido('xlsx', Buffer.from('hola'))).toThrow(BadRequestException);
  });
});

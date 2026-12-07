import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import { MAX_GENERAL, MAX_VIDEO, validarArchivo } from './archivos.reglas';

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

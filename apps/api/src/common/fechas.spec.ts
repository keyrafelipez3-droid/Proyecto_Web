import { diaLocal, esSoloFecha, fechaHoraLocal } from './fechas';

describe('fechas en hora de Bolivia', () => {
  it('lo registrado a las 21:00 en Bolivia queda en el mismo día', () => {
    expect(diaLocal('2026-12-08T01:00:00.000Z')).toBe('2026-12-07');
  });

  it('una fecha sin hora no se mueve de día', () => {
    expect(diaLocal('2026-12-07T00:00:00.000Z')).toBe('2026-12-07');
  });

  it('muestra la hora local con cuatro horas menos que UTC', () => {
    expect(fechaHoraLocal('2026-12-07T20:30:00.000Z')).toBe('2026-12-07 16:30');
  });

  it('reconoce cuándo un valor es solo fecha', () => {
    expect(esSoloFecha(new Date('2026-12-07T00:00:00.000Z'))).toBe(true);
    expect(esSoloFecha(new Date('2026-12-07T10:15:00.000Z'))).toBe(false);
  });
});

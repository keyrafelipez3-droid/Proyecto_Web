import { kilosDe } from './kilos';

describe('kilosDe', () => {
  it('kg queda igual, litros a 1 kg por defecto', () => {
    expect(kilosDe(12, { unidad: 'kg' })).toBe(12);
    expect(kilosDe(10, { unidad: 'l' })).toBe(10);
    expect(kilosDe(10, { unidad: 'l', pesoKg: 0.92 })).toBeCloseTo(9.2);
  });
  it('unidades y paquetes usan el peso por unidad; sin peso no suman', () => {
    expect(kilosDe(24, { unidad: 'unidad', pesoKg: 0.4 })).toBeCloseTo(9.6);
    expect(kilosDe(5, { unidad: 'paquete' })).toBe(0);
  });
});

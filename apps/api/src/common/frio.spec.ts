import { fueraDeRango } from './frio';

describe('cadena de frío', () => {
  it('refrigerado entre 0 y 5 °C', () => {
    expect(fueraDeRango('refrigerado', 4)).toBeNull();
    expect(fueraDeRango('refrigerado', 8)).toMatch(/fuera de rango/);
  });
  it('congelado a -18 °C o menos', () => {
    expect(fueraDeRango('congelado', -20)).toBeNull();
    expect(fueraDeRango('congelado', -10)).toMatch(/-18/);
  });
  it('ambiente no se controla', () => {
    expect(fueraDeRango('ambiente', 30)).toBeNull();
  });
});

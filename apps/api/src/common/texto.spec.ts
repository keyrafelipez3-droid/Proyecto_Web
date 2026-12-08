import { enteroEnLetras, montoEnLetras, normalizar, normalizarDocumento } from './texto';

describe('texto', () => {
  it('normaliza nombres para detectar duplicados', () => {
    expect(normalizar('  Asilo  Santa Ána ')).toBe('asilo santa ana');
    expect(normalizar('Panadería "El Trigal" S.R.L.')).toBe('panaderia el trigal s r l');
  });

  it('normaliza NIT y carnet', () => {
    expect(normalizarDocumento('1234567 LP')).toBe('1234567');
    expect(normalizarDocumento('1.020.304-1B')).toBe('10203041b');
  });

  it('escribe montos en letras', () => {
    expect(enteroEnLetras(1)).toBe('uno');
    expect(enteroEnLetras(21)).toBe('veintiuno');
    expect(enteroEnLetras(100)).toBe('cien');
    expect(enteroEnLetras(101)).toBe('ciento uno');
    expect(enteroEnLetras(1250)).toBe('un mil doscientos cincuenta');
    expect(enteroEnLetras(21000)).toBe('veintiún mil');
    expect(enteroEnLetras(2_000_000)).toBe('dos millones');
    expect(montoEnLetras(1250.5)).toBe('Un mil doscientos cincuenta 50/100 bolivianos');
    expect(montoEnLetras(0.99)).toBe('Cero 99/100 bolivianos');
  });
});

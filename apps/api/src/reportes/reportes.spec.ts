import { validarReporte } from './reportes';

describe('informe mensual de la organización', () => {
  const base = { mes: '2026-11', personas: 40 };
  it('acepta un informe que cuadra', () => {
    expect(() => validarReporte({ ...base, ninos: 20, adultos: 15, adultosMayores: 5, mujeres: 22, hombres: 18 }, '2026-12-08')).not.toThrow();
  });
  it('rechaza edades que no suman el total', () => {
    expect(() => validarReporte({ ...base, ninos: 10 }, '2026-12-08')).toThrow(/deben ser iguales/);
  });
  it('rechaza un mes futuro', () => {
    expect(() => validarReporte({ ...base, mes: '2027-01' }, '2026-12-08')).toThrow(/todavía no llegó/);
  });
});

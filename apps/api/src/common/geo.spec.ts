import { departamentoDesdeTexto } from './geo';

describe('departamentoDesdeTexto', () => {
  it('reconoce capitales y municipios sin importar tildes ni mayúsculas', () => {
    expect(departamentoDesdeTexto('Av. Blanco Galindo, Quillacollo')).toBe('CB');
    expect(departamentoDesdeTexto('POTOSÍ - zona San Roque')).toBe('PT');
    expect(departamentoDesdeTexto('El Alto, Senkata')).toBe('LP');
    expect(departamentoDesdeTexto('Plan 3000')).toBe('SC');
    expect(departamentoDesdeTexto('Sucre')).toBe('CH');
  });

  it('no inventa un departamento cuando el texto no da pistas', () => {
    expect(departamentoDesdeTexto('Calle 5 número 123')).toBeNull();
    expect(departamentoDesdeTexto(undefined, '')).toBeNull();
  });

  it('usa varias fuentes de texto juntas', () => {
    expect(departamentoDesdeTexto(undefined, 'Zona Central', 'Tarija')).toBe('TJ');
  });

  it.each([
    ['Huanuni', 'OR'],
    ['Guayaramerín', 'BE'],
    ['Cobija', 'PA'],
    ['Villa Fátima', 'LP'],
    ['Puerto—Suárez', 'SC'],
    ['AV.  RÍO / SECO', 'LP'],
  ])('reconoce %s como %s', (texto, departamento) => {
    expect(departamentoDesdeTexto(texto)).toBe(departamento);
  });

  it('prioriza la pista más específica cuando aparecen dos departamentos', () => {
    expect(departamentoDesdeTexto('Tarija', 'San Ignacio de Velasco')).toBe('SC');
    expect(departamentoDesdeTexto('San Ignacio de Velasco', 'Tarija')).toBe('SC');
  });

  it('requiere palabras completas y admite entradas sin texto', () => {
    expect(departamentoDesdeTexto('Trinidadito, Sucreño, Cobijamos')).toBeNull();
    expect(departamentoDesdeTexto(null, undefined, ' / — ')).toBeNull();
    expect(departamentoDesdeTexto()).toBeNull();
  });
});

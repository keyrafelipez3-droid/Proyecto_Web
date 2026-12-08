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
});

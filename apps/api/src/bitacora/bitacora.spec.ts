import { diferencias } from './bitacora.service';

describe('diferencias para la bitácora', () => {
  it('solo guarda los campos que cambiaron y nunca contraseñas', () => {
    const antes = { nombre: 'Arroz', unidad: 'kg', password: 'x', vencimiento: new Date('2027-01-01T00:00:00.000Z') };
    const d = diferencias(antes, { nombre: 'Arroz grano de oro', unidad: 'kg', password: 'y', vencimiento: '2027-01-01' });
    expect(d).toEqual([{ campo: 'nombre', antes: 'Arroz', despues: 'Arroz grano de oro' }]);
  });
});

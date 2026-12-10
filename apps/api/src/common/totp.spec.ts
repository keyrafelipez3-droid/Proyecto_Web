import { base32, codigoTotp, desdeBase32, verificarTotp } from './totp';

describe('verificación en dos pasos (TOTP)', () => {
  // Vector de prueba del RFC 6238 (clave ASCII "12345678901234567890", SHA-1)
  const secreto = base32(Buffer.from('12345678901234567890'));

  it('base32 ida y vuelta', () => {
    expect(desdeBase32(secreto).toString()).toBe('12345678901234567890');
  });

  it('coincide con los vectores del RFC 6238', () => {
    expect(codigoTotp(secreto, 59_000)).toBe('287082');
    expect(codigoTotp(secreto, 1_111_111_109_000)).toBe('081804');
    expect(codigoTotp(secreto, 2_000_000_000_000)).toBe('279037');
  });

  it('acepta un paso de desfase y rechaza códigos viejos o mal escritos', () => {
    const ahora = 1_700_000_000_000;
    expect(verificarTotp(secreto, codigoTotp(secreto, ahora - 30_000), ahora)).toBe(true);
    expect(verificarTotp(secreto, codigoTotp(secreto, ahora - 120_000), ahora)).toBe(false);
    expect(verificarTotp(secreto, 'abc123', ahora)).toBe(false);
  });
});

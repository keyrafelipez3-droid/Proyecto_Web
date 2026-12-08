import { createHmac, randomBytes, timingSafeEqual } from 'crypto';

// Verificación en dos pasos con aplicación de autenticación (TOTP, RFC 6238): Google Authenticator,
// Microsoft Authenticator, Authy… El código cambia cada 30 segundos y no depende del correo.
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32(buf: Buffer): string {
  let bits = 0;
  let valor = 0;
  let salida = '';
  for (const byte of buf) {
    valor = (valor << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      salida += BASE32[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) salida += BASE32[(valor << (5 - bits)) & 31];
  return salida;
}

export function desdeBase32(texto: string): Buffer {
  const limpio = texto.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let valor = 0;
  const bytes: number[] = [];
  for (const c of limpio) {
    valor = (valor << 5) | BASE32.indexOf(c);
    bits += 5;
    if (bits >= 8) {
      bytes.push((valor >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export const nuevoSecreto = () => base32(randomBytes(20));

export function codigoTotp(secreto: string, momento = Date.now(), paso = 30): string {
  const contador = Math.floor(momento / 1000 / paso);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(contador));
  const hmac = createHmac('sha1', desdeBase32(secreto)).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const numero = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return String(numero).padStart(6, '0');
}

/** Acepta el código actual y el de 30 s antes o después (relojes de teléfono algo desfasados). */
export function verificarTotp(secreto: string, codigo: string, momento = Date.now()): boolean {
  const limpio = String(codigo ?? '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(limpio)) return false;
  return [-1, 0, 1].some((d) => {
    const esperado = codigoTotp(secreto, momento + d * 30_000);
    return timingSafeEqual(Buffer.from(esperado), Buffer.from(limpio));
  });
}

export const uriTotp = (secreto: string, cuenta: string) =>
  `otpauth://totp/${encodeURIComponent(`BAB:${cuenta}`)}?secret=${secreto}&issuer=${encodeURIComponent('Banco de Alimentos de Bolivia')}&algorithm=SHA1&digits=6&period=30`;

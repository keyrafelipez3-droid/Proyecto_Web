import { Matches } from 'class-validator';

/** Teléfono boliviano: celular de 8 dígitos (6 o 7 al inicio) o fijo de 7 dígitos. Igual que en la web. */
export const TELEFONO_BO = /^[67]\d{7}$|^[2-4]\d{6}$/;

export const EsTelefono = () =>
  Matches(TELEFONO_BO, {
    message: 'El teléfono debe tener 8 dígitos (celular, empieza en 6 o 7) o 7 dígitos (fijo)',
  });

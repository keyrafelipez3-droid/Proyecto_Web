import type { Campo } from '@/components/ui/campos';
import { leer } from './formato';

/** Validaciones de los formularios (se revisan antes de llamar a la API). */

/** Misma regla que la API: 8+ caracteres con letras y números. Devuelve el mensaje de error o ''. */
export const claveSegura = (v: string) =>
  !v ? 'Escribe una contraseña' : v.length < 8 || !/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(v) || !/\d/.test(v) ? 'Mínimo 8 caracteres, con letras y números' : '';

export const esEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/** Reglas reutilizables para la propiedad "patron" de un campo. */
export const PATRONES = {
  telefono: { re: /^[67]\d{7}$|^[2-4]\d{6}$/, mensaje: 'Teléfono boliviano: 8 dígitos (celular, empieza en 6 o 7) o 7 dígitos (fijo)' },
  nit: { re: /^\d{7,13}$/, mensaje: 'El NIT tiene solo números (7 a 13 dígitos)' },
  nitCi: { re: /^\d{5,13}(\s?-?\s?[A-Za-z0-9]{1,3})?$/, mensaje: 'NIT o CI: solo números, opcionalmente con complemento (ej. 7654321 CB)' },
  nombre: { re: /^.{2,120}$/, mensaje: 'Debe tener entre 2 y 120 caracteres' },
} as const;

export type Errores = Record<string, string>;

function validarValor(c: Campo, v: unknown): string {
  const vacio = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);
  const requerido = 'requerido' in c && c.requerido;
  if (vacio) return requerido ? `${c.etiqueta} es obligatorio` : '';

  switch (c.tipo) {
    case 'email':
      return esEmail(String(v)) ? '' : 'El email no tiene un formato válido (ejemplo: nombre@empresa.bo)';
    case 'number': {
      const n = Number(v);
      if (Number.isNaN(n)) return 'Debe ser un número';
      if (c.min !== undefined && n < c.min) return `Debe ser ${c.min === 0 ? 'cero o más' : `mayor o igual a ${c.min}`}`;
      if (c.max !== undefined && n > c.max) return `Debe ser menor o igual a ${c.max}`;
      if (c.entero && !Number.isInteger(n)) return 'Debe ser un número entero';
      if (c.positivo && n <= 0) return 'Debe ser mayor a cero';
      return '';
    }
    case 'date': {
      const d = new Date(String(v));
      if (Number.isNaN(d.getTime())) return 'Fecha no válida';
      const anio = d.getUTCFullYear();
      if (anio < 2000 || anio > 2100) return 'Revisa el año de la fecha';
      if (c.noFutura && String(v) > new Date().toLocaleDateString('en-CA')) return 'La fecha no puede ser futura';
      return '';
    }
    case 'password':
      return claveSegura(String(v));
    case 'text':
    case 'textarea': {
      const s = String(v).trim();
      if (requerido && !s) return `${c.etiqueta} es obligatorio`;
      if (c.patron && s && !c.patron.re.test(s)) return c.patron.mensaje;
      if (c.maxLargo && s.length > c.maxLargo) return `Máximo ${c.maxLargo} caracteres`;
      return '';
    }
    default:
      return '';
  }
}

/**
 * Revisa todos los campos. Las claves de error son la ruta del campo
 * (por ejemplo "contacto.email" o "items.0.cantidad" para listas).
 */
export function validarCampos(campos: Campo[], valores: Record<string, unknown>): Errores {
  const errores: Errores = {};
  for (const c of campos) {
    const v = leer(valores, c.clave);
    if (c.tipo === 'lista') {
      const filas = (v as Record<string, unknown>[]) ?? [];
      if (c.minimo && filas.length < c.minimo) errores[c.clave] = `Agrega al menos ${c.minimo}`;
      filas.forEach((fila, i) => {
        for (const sc of c.subcampos) {
          const msg = validarValor(sc, leer(fila, sc.clave));
          if (msg) errores[`${c.clave}.${i}.${sc.clave}`] = msg;
        }
      });
      continue;
    }
    const msg = validarValor(c, v);
    if (msg) errores[c.clave] = msg;
  }
  return errores;
}

/** Valida que "hasta" no sea anterior a "desde". */
export function rangoFechas(valores: Record<string, unknown>, desde: string, hasta: string, mensaje: string): Errores {
  const a = leer(valores, desde);
  const b = leer(valores, hasta);
  return a && b && String(b) < String(a) ? { [hasta]: mensaje } : {};
}

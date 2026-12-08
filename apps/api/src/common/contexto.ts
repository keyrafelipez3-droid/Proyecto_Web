import { AsyncLocalStorage } from 'async_hooks';

/** Datos de la petición en curso que la bitácora necesita sin pasarlos de función en función. */
export interface ContextoPeticion {
  ip?: string;
  usuarioId?: string;
}

export const contexto = new AsyncLocalStorage<ContextoPeticion>();

export const ipActual = () => contexto.getStore()?.ip;

export const usuarioActualId = () => contexto.getStore()?.usuarioId;

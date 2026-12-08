import { isValidElement, type ReactNode } from 'react';

/** Saca el texto visible de lo que dibuja una celda (para exportar la tabla a Excel). */
export function textoDeNodo(nodo: ReactNode): string {
  if (nodo === null || nodo === undefined || typeof nodo === 'boolean') return '';
  if (typeof nodo === 'string' || typeof nodo === 'number' || typeof nodo === 'bigint') return String(nodo);
  if (Array.isArray(nodo)) return nodo.map(textoDeNodo).join('');
  if (isValidElement(nodo)) {
    const props = nodo.props as { children?: ReactNode; valor?: unknown; href?: string };
    if (props.children !== undefined) return textoDeNodo(props.children);
    if (typeof props.valor === 'string') return props.valor;
    return '';
  }
  return '';
}

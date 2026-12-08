/**
 * Cadena de frío. Rangos usados por los bancos de alimentos de referencia (Feeding America: refrigerado
 * 1,7–4,4 °C y congelado ≤ -17,8 °C; FEBA y Reglamento (UE) 2021/1374: congelado a -18 °C o menos).
 * Se deja un margen hasta 5 °C para el refrigerado.
 */
export const RANGOS_FRIO: Record<string, { min: number; max: number; texto: string }> = {
  refrigerado: { min: 0, max: 5, texto: 'entre 0 °C y 5 °C' },
  congelado: { min: -40, max: -18, texto: '-18 °C o menos' },
};

/** Devuelve el motivo si la temperatura está fuera de rango para esa conservación; null si está bien o no aplica. */
export function fueraDeRango(conservacion: string | undefined, valor: number): string | null {
  const r = RANGOS_FRIO[conservacion ?? ''];
  if (!r) return null;
  if (valor < r.min || valor > r.max) return `${valor} °C está fuera de rango para ${conservacion} (debe estar ${r.texto})`;
  return null;
}

export const TIPOS_FECHA = ['vencimiento', 'consumo_preferente'] as const;

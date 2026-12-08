/**
 * Conversión a kilos: es el indicador base que piden la Global FoodBanking Network (volumen de alimento),
 * FEBA y los donantes. Cada producto guarda cuánto pesa una unidad o paquete (pesoKg); un litro se
 * toma como 1 kg si no se indica otra cosa.
 */
export function kilosDe(cantidad: number, producto: { unidad?: string; pesoKg?: number | null } | null | undefined): number {
  if (!producto) return 0;
  if (producto.unidad === 'kg') return cantidad;
  const peso = Number(producto.pesoKg);
  if (producto.unidad === 'l') return cantidad * (peso > 0 ? peso : 1);
  return peso > 0 ? cantidad * peso : 0;
}

/**
 * Emisiones evitadas por kilo de alimento rescatado (kg de CO2 equivalente por kg).
 * Valor por defecto: FAO, "Food wastage footprint" (2013): 3,3 Gt CO2e por 1,3 Gt de alimento
 * desperdiciado ≈ 2,5 kg CO2e/kg. Cada categoría puede tener su propio factor.
 */
export const FACTOR_CO2_DEFECTO = 2.5;

/** Etapas de agregación que agregan `kg` y `co2` a cada documento a partir de `cantidad` y `productoId`. */
export function etapasKilos(campoCantidad: string, campoProducto: string) {
  return [
    { $lookup: { from: 'productos', localField: campoProducto, foreignField: '_id', as: '_p' } },
    { $set: { _p: { $arrayElemAt: ['$_p', 0] } } },
    { $lookup: { from: 'categorias', localField: '_p.categoriaId', foreignField: '_id', as: '_c' } },
    {
      $set: {
        kg: {
          $switch: {
            branches: [
              { case: { $eq: ['$_p.unidad', 'kg'] }, then: `$${campoCantidad}` },
              {
                case: { $eq: ['$_p.unidad', 'l'] },
                then: { $multiply: [`$${campoCantidad}`, { $cond: [{ $gt: ['$_p.pesoKg', 0] }, '$_p.pesoKg', 1] }] },
              },
            ],
            default: { $multiply: [`$${campoCantidad}`, { $ifNull: ['$_p.pesoKg', 0] }] },
          },
        },
        factorCo2: { $ifNull: [{ $arrayElemAt: ['$_c.factorCo2', 0] }, FACTOR_CO2_DEFECTO] },
      },
    },
    { $set: { co2: { $multiply: ['$kg', '$factorCo2'] } } },
  ];
}

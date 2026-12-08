/** Lista de chequeo de la visita de monitoreo (la misma que valida la API en visitas/visita.schema.ts). */
export const PUNTOS_VISITA = [
  { clave: 'almacenSeguro', texto: 'Almacén limpio, seco, sin plagas y con los alimentos sobre tarimas o estantes' },
  { clave: 'frioControlado', texto: 'Refrigerador o congelador con termómetro y temperatura en rango (si recibe fríos)' },
  { clave: 'primeroEnVencer', texto: 'Entrega primero lo que vence antes y no guarda productos vencidos' },
  { clave: 'registrosAlDia', texto: 'Lleva registro de personas atendidas y de lo recibido' },
  { clave: 'personaCapacitada', texto: 'Al menos una persona capacitada en manipulación de alimentos' },
  { clave: 'sinCobro', texto: 'No cobra ni vende los alimentos donados' },
  { clave: 'sinDiscriminacion', texto: 'Atiende sin discriminar (religión, origen, partido político, etc.) y sin exigir nada a cambio' },
  { clave: 'avisosRetiro', texto: 'Sabe qué hacer si el banco avisa un retiro de producto' },
] as const;

export type Ruta =
  | { pantalla: 'inicio' }
  | { pantalla: 'recepcion' }
  | { pantalla: 'nuevaDonacion' }
  | { pantalla: 'recibir'; donacionId: string; donante: string }
  | { pantalla: 'stock' };

export type Navegar = (r: Ruta) => void;

export const TITULOS: Record<Ruta['pantalla'], string> = {
  inicio: 'Banco de Alimentos',
  recepcion: 'Donaciones por recibir',
  nuevaDonacion: 'Nueva donación',
  recibir: 'Recibir donación',
  stock: 'Stock',
};

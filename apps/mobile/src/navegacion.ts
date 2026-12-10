export type Ruta =
  | { pantalla: 'inicio' }
  | { pantalla: 'recepcion' }
  | { pantalla: 'nuevaDonacion' }
  | { pantalla: 'recibir'; donacionId: string; donante: string }
  | { pantalla: 'stock' }
  | { pantalla: 'lotes' }
  | { pantalla: 'lote'; loteId: string }
  | { pantalla: 'movimiento'; loteId: string; codigo: string }
  | { pantalla: 'solicitudes' }
  | { pantalla: 'solicitud'; solicitudId: string }
  | { pantalla: 'entregar'; solicitudId: string }
  | { pantalla: 'entregas' }
  | { pantalla: 'nuevaSolicitud' }
  | { pantalla: 'viaje' }
  | { pantalla: 'donar' }
  | { pantalla: 'escanear' }
  | { pantalla: 'temperaturas' }
  | { pantalla: 'reporteMensual' }
  | { pantalla: 'avisos' }
  | { pantalla: 'mensajes' }
  | { pantalla: 'conversacion'; conversacionId: string }
  | { pantalla: 'nuevaConversacion' }
  | { pantalla: 'cuenta' }
  | { pantalla: 'certificado' };

export type Navegar = (r: Ruta) => void;

export const TITULOS: Record<Ruta['pantalla'], string> = {
  inicio: 'Banco de Alimentos',
  recepcion: 'Donaciones por recibir',
  nuevaDonacion: 'Nueva donación',
  recibir: 'Recibir donación',
  stock: 'Stock',
  lotes: 'Lotes',
  lote: 'Historia del lote',
  movimiento: 'Registrar movimiento',
  solicitudes: 'Solicitudes',
  solicitud: 'Detalle de la solicitud',
  entregar: 'Entregar alimentos',
  entregas: 'Entregas',
  nuevaSolicitud: 'Pedir alimentos',
  viaje: 'El viaje de un alimento',
  donar: 'Donar',
  escanear: 'Escanear etiqueta',
  temperaturas: 'Temperaturas (frío)',
  reporteMensual: 'Informe del mes',
  avisos: 'Avisos',
  mensajes: 'Mensajes con el Banco',
  conversacion: 'Conversación',
  nuevaConversacion: 'Escribir al Banco',
  cuenta: 'Mi cuenta',
  certificado: 'Mi certificado',
};

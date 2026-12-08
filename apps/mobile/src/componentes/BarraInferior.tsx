import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colores } from '../ui';
import type { Navegar, Ruta } from '../navegacion';

type Pestana = {
  pantalla: 'inicio' | 'recepcion' | 'lotes' | 'solicitudes' | 'stock';
  texto: string;
  icono: keyof typeof Ionicons.glyphMap;
};

const PESTANAS: Pestana[] = [
  { pantalla: 'inicio', texto: 'Inicio', icono: 'home-outline' },
  { pantalla: 'recepcion', texto: 'Recibir', icono: 'download-outline' },
  { pantalla: 'lotes', texto: 'Lotes', icono: 'layers-outline' },
  { pantalla: 'solicitudes', texto: 'Pedidos', icono: 'clipboard-outline' },
  { pantalla: 'stock', texto: 'Stock', icono: 'cube-outline' },
];

const SECCION: Record<Ruta['pantalla'], Pestana['pantalla']> = {
  inicio: 'inicio',
  recepcion: 'recepcion',
  nuevaDonacion: 'recepcion',
  recibir: 'recepcion',
  stock: 'stock',
  lotes: 'lotes',
  lote: 'lotes',
  movimiento: 'lotes',
  solicitudes: 'solicitudes',
  solicitud: 'solicitudes',
  entregar: 'solicitudes',
  entregas: 'solicitudes',
  nuevaSolicitud: 'solicitudes',
  viaje: 'inicio',
  donar: 'inicio',
  escanear: 'lotes',
  temperaturas: 'stock',
  reporteMensual: 'inicio',
  avisos: 'inicio',
  mensajes: 'inicio',
  conversacion: 'inicio',
  nuevaConversacion: 'inicio',
  cuenta: 'inicio',
  certificado: 'inicio',
};

export function BarraInferior({ actual, ir, abajo }: { actual: Ruta['pantalla']; ir: Navegar; abajo: number }) {
  const seccion = SECCION[actual];
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: colores.borde,
        paddingBottom: abajo,
      }}
    >
      {PESTANAS.map((p) => {
        const activa = p.pantalla === seccion;
        return (
          <Pressable
            key={p.pantalla}
            accessibilityRole="tab"
            accessibilityState={{ selected: activa }}
            accessibilityLabel={p.texto}
            onPress={() => ir({ pantalla: p.pantalla })}
            style={{ flex: 1, alignItems: 'center', paddingVertical: 10, minHeight: 56, gap: 2 }}
          >
            <Ionicons name={activa ? (p.icono.replace('-outline', '') as Pestana['icono']) : p.icono} size={24} color={activa ? colores.primario : colores.suave} />
            <Text style={{ fontSize: 11, fontWeight: activa ? '700' : '500', color: activa ? colores.primario : colores.suave }}>{p.texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

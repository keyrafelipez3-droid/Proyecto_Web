import { ComponentType, Ref, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { colores, estilos } from '../ui';
import { ESCENA_HTML } from './escenaHtml';

const PARADAS: { titulo: string; texto: string; icono: keyof typeof Ionicons.glyphMap }[] = [
  {
    titulo: 'Llega la donación',
    texto: 'Un supermercado, un productor o una familia avisa lo que va a dar. El camión llega al almacén y la donación queda anotada con el nombre de quien la dio.',
    icono: 'bus-outline',
  },
  {
    titulo: 'La pesamos y revisamos',
    texto: 'Cada kilo queda registrado. Lo que no está apto se aparta con su motivo y nunca entra al inventario.',
    icono: 'scale-outline',
  },
  {
    titulo: 'Se guarda como lote',
    texto: 'Con su fecha de vencimiento y su lugar en el estante. El semáforo avisa qué vence primero, y eso es lo que sale antes.',
    icono: 'layers-outline',
  },
  {
    titulo: 'Una organización la pide',
    texto: 'Comedores, hogares y albergues verificados piden lo que necesitan desde su cuenta. El banco aprueba y prepara el pedido.',
    icono: 'clipboard-outline',
  },
  {
    titulo: 'Llega a la mesa',
    texto: 'La entrega sale con comprobante firmado, y quien donó puede ver a cuántas personas llegó lo que dio.',
    icono: 'restaurant-outline',
  },
];

const TOTAL = 4.5;

type Lienzo = { injectJavaScript(codigo: string): void };
const Web = WebView as unknown as ComponentType<Record<string, unknown> & { ref?: Ref<Lienzo> }>;

export function ViajeScreen() {
  const web = useRef<Lienzo>(null);
  const [parada, setParada] = useState(0);
  const [estado, setEstado] = useState<'cargando' | 'lista' | 'sin3d'>('cargando');
  const aparece = useRef(new Animated.Value(1)).current;

  const ir = (k: number) => {
    const destino = Math.max(0, Math.min(PARADAS.length - 1, k));
    setParada(destino);
    web.current?.injectJavaScript(`window.irA && window.irA(${destino / TOTAL});true;`);
    aparece.setValue(0);
    Animated.timing(aparece, { toValue: 1, duration: 320, useNativeDriver: true }).start();
  };

  if (estado === 'sin3d') {
    return (
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Text style={estilos.subtitulo}>El viaje de un alimento</Text>
        {PARADAS.map((p, k) => (
          <View key={p.titulo} style={[estilos.tarjeta, { flexDirection: 'row', gap: 14, alignItems: 'flex-start' }]}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colores.primarioClaro, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={p.icono} size={22} color={colores.primario} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: colores.primario, fontWeight: '700', fontSize: 13 }}>{k + 1} de 5</Text>
              <Text style={{ fontSize: 17, fontWeight: '800', color: colores.texto }}>{p.titulo}</Text>
              <Text style={{ color: colores.suave, fontSize: 15, lineHeight: 21 }}>{p.texto}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    );
  }

  const p = PARADAS[parada];
  const ultima = parada === PARADAS.length - 1;

  return (
    <View style={{ flex: 1, backgroundColor: '#fbf3e4' }}>
      <Web
        ref={web}
        source={{ html: ESCENA_HTML }}
        originWhitelist={['*']}
        style={{ flex: 1, backgroundColor: '#fbf3e4' }}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        androidLayerType="hardware"
        javaScriptEnabled
        onMessage={(e: { nativeEvent: { data: string } }) => {
          if (e.nativeEvent.data === 'lista') setEstado('lista');
          if (e.nativeEvent.data === 'sin3d') setEstado('sin3d');
        }}
        onError={() => setEstado('sin3d')}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
      {estado === 'cargando' && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <ActivityIndicator color={colores.primario} size="large" />
          <Text style={estilos.suave}>Armando el almacén…</Text>
        </View>
      )}
      <View style={{ paddingHorizontal: 12, paddingTop: 4, paddingBottom: 12, gap: 10 }}>
        <Animated.View
          style={[
            estilos.tarjeta,
            {
              gap: 6,
              shadowColor: '#2e1f16',
              shadowOpacity: 0.18,
              shadowRadius: 14,
              shadowOffset: { width: 0, height: 6 },
              elevation: 6,
              opacity: aparece,
              transform: [{ translateY: aparece.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
            },
          ]}
          accessibilityLiveRegion="polite"
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name={p.icono} size={18} color={colores.primario} />
            <Text style={{ color: colores.primario, fontWeight: '700', fontSize: 13 }}>{parada + 1} de 5</Text>
          </View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#2e1f16' }}>{p.titulo}</Text>
          <Text style={{ color: '#5c4a3d', fontSize: 15, lineHeight: 21 }}>{p.texto}</Text>
        </Animated.View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Parada anterior"
            disabled={parada === 0}
            onPress={() => ir(parada - 1)}
            style={({ pressed }) => ({
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: '#fff',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: parada === 0 ? 0.4 : pressed ? 0.7 : 1,
              elevation: 3,
            })}
          >
            <Ionicons name="chevron-back" size={24} color="#2e1f16" />
          </Pressable>
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
            {PARADAS.map((x, k) => (
              <Pressable
                key={x.titulo}
                accessibilityRole="button"
                accessibilityLabel={`Ir a: ${x.titulo}`}
                hitSlop={8}
                onPress={() => ir(k)}
                style={{
                  width: k === parada ? 22 : 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: k === parada ? colores.naranja : k < parada ? '#2e1f16' : '#d9cfc4',
                }}
              />
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ultima ? 'Ver el viaje de nuevo' : 'Siguiente parada'}
            onPress={() => ir(ultima ? 0 : parada + 1)}
            style={({ pressed }) => ({
              height: 48,
              paddingHorizontal: 18,
              borderRadius: 24,
              backgroundColor: colores.primario,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              opacity: pressed ? 0.8 : 1,
              elevation: 3,
            })}
          >
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>{ultima ? 'De nuevo' : 'Siguiente'}</Text>
            <Ionicons name={ultima ? 'refresh' : 'chevron-forward'} size={18} color="#fff" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colores } from '../ui';

export interface MensajeAviso {
  id: number;
  titulo: string;
  detalle?: string;
}

export function Aviso({ mensaje, alTerminar }: { mensaje: MensajeAviso | null; alTerminar: () => void }) {
  const entrada = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!mensaje) return;
    AccessibilityInfo.announceForAccessibility(`${mensaje.titulo}. ${mensaje.detalle ?? ''}`);
    entrada.setValue(0);
    const animacion = Animated.sequence([
      Animated.spring(entrada, { toValue: 1, useNativeDriver: true, friction: 6 }),
      Animated.delay(2800),
      Animated.timing(entrada, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]);
    animacion.start(({ finished }) => finished && alTerminar());
    return () => animacion.stop();
  }, [mensaje, entrada, alTerminar]);

  if (!mensaje) return null;

  return (
    <Animated.View
      accessibilityRole="alert"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 96,
        backgroundColor: colores.verde,
        borderRadius: 14,
        padding: 14,
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 6,
        opacity: entrada,
        transform: [
          { translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) },
          { scale: entrada.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
        ],
      }}
    >
      <Ionicons name="checkmark-circle" size={30} color="#fff" />
      <Animated.View style={{ flex: 1 }}>
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{mensaje.titulo}</Text>
        {mensaje.detalle ? <Text style={{ color: '#e8f5ea', fontSize: 13 }}>{mensaje.detalle}</Text> : null}
      </Animated.View>
    </Animated.View>
  );
}

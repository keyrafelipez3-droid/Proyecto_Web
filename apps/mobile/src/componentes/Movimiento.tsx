import { ReactNode, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleProp, Text, TextStyle, ViewStyle } from 'react-native';

const salida = Easing.bezier(0.16, 1, 0.3, 1);

function usarSinMovimiento() {
  const [sin, setSin] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setSin);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setSin);
    return () => sub.remove();
  }, []);
  return sin;
}

export function Entrada({ children, retraso = 0, desde = 18, style }: { children: ReactNode; retraso?: number; desde?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  const sin = usarSinMovimiento();
  useEffect(() => {
    if (sin) {
      v.setValue(1);
      return;
    }
    const a = Animated.timing(v, { toValue: 1, duration: 650, delay: retraso, easing: salida, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, retraso, sin]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [desde, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

export function Contador({ valor, style, sufijo = '' }: { valor: number; style?: StyleProp<TextStyle>; sufijo?: string }) {
  const v = useRef(new Animated.Value(0)).current;
  const [mostrado, setMostrado] = useState(0);
  const sin = usarSinMovimiento();
  useEffect(() => {
    if (sin) {
      setMostrado(valor);
      return;
    }
    const id = v.addListener(({ value }) => setMostrado(Math.round(value)));
    const a = Animated.timing(v, { toValue: valor, duration: 1400, easing: salida, useNativeDriver: false });
    a.start();
    return () => {
      a.stop();
      v.removeListener(id);
    };
  }, [v, valor, sin]);
  return (
    <Text style={style} accessibilityLabel={`${valor.toLocaleString('es-BO')}${sufijo}`}>
      {mostrado.toLocaleString('es-BO')}
      {sufijo}
    </Text>
  );
}

export function Pulso({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  const sin = usarSinMovimiento();
  useEffect(() => {
    if (sin) return;
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.delay(1600),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [v, sin]);
  return <Animated.View style={[style, { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] }) }] }]}>{children}</Animated.View>;
}

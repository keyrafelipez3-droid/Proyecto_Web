import { Image, Text, View } from 'react-native';
import { colores } from '../ui';

/** Foto de perfil o, si no tiene, sus iniciales sobre un círculo de color. */
export function Avatar({ nombre, foto, tam = 36, borde }: { nombre: string; foto?: string | null; tam?: number; borde?: string }) {
  const iniciales = nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  const marco = { width: tam, height: tam, borderRadius: tam / 2, borderWidth: borde ? 2 : 0, borderColor: borde };
  if (foto) return <Image source={{ uri: foto }} style={marco} accessibilityLabel={`Foto de ${nombre}`} />;
  return (
    <View style={[marco, { backgroundColor: colores.naranja, alignItems: 'center', justifyContent: 'center' }]} accessibilityLabel={`Iniciales de ${nombre}`}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: tam * 0.4 }}>{iniciales || '?'}</Text>
    </View>
  );
}

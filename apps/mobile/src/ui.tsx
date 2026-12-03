import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const colores = {
  primario: '#c02126',
  primarioOscuro: '#8e161a',
  primarioClaro: '#fef2f2',
  verde: '#379542',
  verdeClaro: '#e8f5ea',
  naranja: '#f39900',
  fondo: '#f7f6f4',
  borde: '#e6e1dc',
  texto: '#222222',
  suave: '#666666',
  peligro: '#b3261e',
  peligroClaro: '#fdecea',
};

export function Boton({
  texto,
  onPress,
  cargando,
  secundario,
  deshabilitado,
}: {
  texto: string;
  onPress: () => void;
  cargando?: boolean;
  secundario?: boolean;
  deshabilitado?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={cargando || deshabilitado}
      style={({ pressed }) => [
        estilos.boton,
        secundario && estilos.botonSecundario,
        (pressed || cargando || deshabilitado) && { opacity: 0.7 },
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={secundario ? colores.primario : '#fff'} />
      ) : (
        <Text style={[estilos.botonTexto, secundario && { color: colores.primario }]}>{texto}</Text>
      )}
    </Pressable>
  );
}

export function Campo({
  etiqueta,
  error,
  secreto,
  style,
  ...props
}: TextInputProps & { etiqueta: string; error?: string; secreto?: boolean }) {
  const [ver, setVer] = useState(false);
  return (
    <View style={{ gap: 4, flex: 1 }}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          placeholderTextColor="#9aa19c"
          style={[estilos.input, secreto && { paddingRight: 48 }, error ? { borderColor: colores.peligro, borderWidth: 1.5 } : null, style]}
          secureTextEntry={secreto && !ver}
          aria-invalid={Boolean(error)}
          {...props}
        />
        {secreto ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setVer((v) => !v)}
            hitSlop={10}
            style={{ position: 'absolute', right: 12, padding: 4 }}
          >
            <Ionicons name={ver ? 'eye-off-outline' : 'eye-outline'} size={22} color={colores.suave} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityLiveRegion="polite">
          <Ionicons name="alert-circle" size={16} color={colores.peligro} />
          <Text style={{ color: colores.peligro, fontSize: 14, flex: 1 }}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function Error({ texto }: { texto?: string }) {
  if (!texto) return null;
  return <Text style={estilos.error}>{texto}</Text>;
}

export function Chips<T extends { _id: string }>({
  opciones,
  valor,
  onChange,
  mostrar,
}: {
  opciones: T[];
  valor?: string;
  onChange: (id: string) => void;
  mostrar: (o: T) => string;
}) {
  return (
    <View style={estilos.chips}>
      {opciones.map((o) => {
        const activo = o._id === valor;
        return (
          <Pressable
            key={o._id}
            accessibilityRole="button"
            accessibilityState={{ selected: activo }}
            onPress={() => onChange(o._id)}
            style={[estilos.chip, activo && estilos.chipActivo]}
          >
            <Text style={[estilos.chipTexto, activo && { color: '#fff' }]}>{mostrar(o)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Insignia({ texto, color }: { texto: string; color: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: `${color}1A`, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ color, fontSize: 12, fontWeight: '700' }}>{texto}</Text>
    </View>
  );
}

export function Barra({ valor, color = colores.verde }: { valor: number; color?: string }) {
  const ancho = Math.max(0, Math.min(1, valor));
  return (
    <View style={{ height: 8, borderRadius: 999, backgroundColor: colores.borde, overflow: 'hidden' }}>
      <View style={{ width: `${ancho * 100}%`, height: '100%', backgroundColor: color, borderRadius: 999 }} />
    </View>
  );
}

export function Vacio({ texto }: { texto: string }) {
  return (
    <View style={[estilos.tarjeta, { alignItems: 'center', paddingVertical: 24 }]}>
      <Text style={[estilos.suave, { textAlign: 'center' }]}>{texto}</Text>
    </View>
  );
}

export const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  contenido: { padding: 18, gap: 14, paddingBottom: 40 },
  titulo: { fontSize: 24, fontWeight: '700', color: colores.texto },
  subtitulo: { fontSize: 16, fontWeight: '600', color: colores.texto, marginTop: 6 },
  texto: { fontSize: 15, color: colores.texto },
  suave: { fontSize: 13, color: colores.suave },
  etiqueta: { fontSize: 13, fontWeight: '600', color: colores.texto },
  input: {
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    backgroundColor: '#fff',
    color: colores.texto,
    minHeight: 46,
  },
  boton: {
    backgroundColor: colores.primario,
    borderRadius: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  botonSecundario: { backgroundColor: '#fff', borderWidth: 1, borderColor: colores.borde },
  botonTexto: { color: '#fff', fontWeight: '700', fontSize: 16 },
  error: {
    backgroundColor: colores.peligroClaro,
    color: colores.peligro,
    padding: 10,
    borderRadius: 8,
    fontSize: 14,
  },
  tarjeta: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colores.borde,
    gap: 4,
  },
  fila: { flexDirection: 'row', gap: 10, alignItems: 'flex-end' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colores.borde,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
    minHeight: 40,
    justifyContent: 'center',
  },
  chipActivo: { backgroundColor: colores.primario, borderColor: colores.primario },
  chipTexto: { color: colores.texto, fontSize: 14 },
  cabecera: {
    backgroundColor: colores.primario,
    paddingHorizontal: 18,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cabeceraTexto: { color: '#fff', fontSize: 18, fontWeight: '700', flex: 1 },
  volver: { color: '#fff', fontSize: 16, paddingVertical: 6, paddingRight: 8 },
});

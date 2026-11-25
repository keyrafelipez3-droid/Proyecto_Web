import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';

export const colores = {
  verde: '#1d5c3f',
  verdeOscuro: '#143f2b',
  verdeClaro: '#e7f1eb',
  naranja: '#d9731a',
  fondo: '#f6f5f1',
  borde: '#e2dfd6',
  texto: '#1f2421',
  suave: '#5d655f',
  peligro: '#b3261e',
  peligroClaro: '#fbe9e7',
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
        <ActivityIndicator color={secundario ? colores.verde : '#fff'} />
      ) : (
        <Text style={[estilos.botonTexto, secundario && { color: colores.verde }]}>{texto}</Text>
      )}
    </Pressable>
  );
}

export function Campo({ etiqueta, ...props }: TextInputProps & { etiqueta: string }) {
  return (
    <View style={{ gap: 4, flex: 1 }}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <TextInput placeholderTextColor="#9aa19c" style={estilos.input} {...props} />
    </View>
  );
}

export function Error({ texto }: { texto?: string }) {
  if (!texto) return null;
  return <Text style={estilos.error}>{texto}</Text>;
}

/** Selector simple con "chips" (no necesita librerías nativas). */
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
    backgroundColor: colores.verde,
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
  chipActivo: { backgroundColor: colores.verde, borderColor: colores.verde },
  chipTexto: { color: colores.texto, fontSize: 14 },
  cabecera: {
    backgroundColor: colores.verdeOscuro,
    paddingHorizontal: 18,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cabeceraTexto: { color: '#fff', fontSize: 18, fontWeight: '700', flex: 1 },
  volver: { color: '#fff', fontSize: 16, paddingVertical: 6, paddingRight: 8 },
});

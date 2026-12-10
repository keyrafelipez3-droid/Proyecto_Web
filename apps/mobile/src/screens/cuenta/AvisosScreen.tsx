import { useEffect } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avisos, destinoDeEnlace, NivelAviso } from '../../lib/avisos';
import { fechaHora } from '../../lib/formato';
import { Boton, colores, Error, estilos, Vacio } from '../../ui';
import type { Navegar } from '../../navegacion';

const NIVEL: Record<NivelAviso, { color: string; fondo: string; icono: keyof typeof Ionicons.glyphMap }> = {
  peligro: { color: colores.peligro, fondo: colores.peligroClaro, icono: 'alert-circle' },
  atencion: { color: '#9a5b00', fondo: '#fff4e0', icono: 'warning' },
  info: { color: '#2563a8', fondo: '#e8f0fb', icono: 'information-circle' },
  ok: { color: colores.verde, fondo: colores.verdeClaro, icono: 'checkmark-circle' },
};

/** Panel de avisos del teléfono: lo mismo que la campana de la web, agrupado por tema y según el rol. */
export function AvisosScreen({ avisos, rol, ir }: { avisos: Avisos; rol: string; ir: Navegar }) {
  const { grupos, error, cargando, cargar, marcarVistos } = avisos;

  // Al abrir la pantalla los avisos quedan vistos y la campana vuelve a cero
  useEffect(() => {
    marcarVistos();
  }, [grupos, marcarVistos]);

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} />}>
      <Text style={estilos.suave}>Se actualizan solos cada minuto mientras la app está abierta. Desliza hacia abajo para revisar ahora.</Text>
      <Error texto={error} />
      {!cargando && !error && grupos.length === 0 ? <Vacio texto="No hay avisos por ahora. Todo en orden." /> : null}
      {grupos.map((g) => (
        <View key={g.tema} style={{ gap: 8 }}>
          <Text style={estilos.subtitulo}>
            {g.titulo} ({g.items.length})
          </Text>
          {g.items.map((a) => {
            const n = NIVEL[a.nivel] ?? NIVEL.info;
            return (
              <Pressable
                key={a.clave}
                accessibilityRole="button"
                accessibilityHint="Abre el detalle"
                onPress={() => ir(destinoDeEnlace(a.enlace, rol))}
                style={({ pressed }) => [
                  { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, backgroundColor: n.fondo, alignItems: 'flex-start' },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ionicons name={n.icono} size={22} color={n.color} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ color: n.color, fontWeight: a.sinLeer ? '800' : '600', fontSize: 15 }}>{a.texto}</Text>
                  {a.detalle ? <Text style={{ color: colores.texto, fontSize: 14 }}>{a.detalle}</Text> : null}
                  {a.fecha ? <Text style={estilos.suave}>{fechaHora(a.fecha)}</Text> : null}
                </View>
                <Ionicons name="chevron-forward" size={18} color={n.color} />
              </Pressable>
            );
          })}
        </View>
      ))}
      <Boton secundario texto="Mensajes con el Banco" onPress={() => ir({ pantalla: 'mensajes' })} />
    </ScrollView>
  );
}

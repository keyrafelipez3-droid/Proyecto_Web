import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pagina } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { beneficiario, fechaHora } from '../../lib/formato';
import { colores, Error, estilos, Vacio } from '../../ui';

export interface Entrega {
  _id: string;
  codigo: string;
  fecha: string;
  personas?: number;
  observaciones?: string;
  recibidoPor?: { nombre: string; ci?: string; telefono?: string };
  responsableId?: { nombre: string };
  solicitudId?: {
    _id: string;
    organizacionId?: { nombre: string } | null;
    emergenciaId?: { tipo: string; zona: string } | null;
  };
  items: { productoId?: { nombre: string; unidad: string }; loteId?: { codigo: string }; cantidad: number }[];
}

export function EntregasScreen() {
  const entregas = usarCarga<Pagina<Entrega>>('/entregas?limit=100');
  const [abierta, setAbierta] = useState<string>();
  const lista = entregas.datos?.data ?? [];
  const personas = lista.reduce((a, e) => a + (e.personas ?? 0), 0);

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      refreshControl={<RefreshControl refreshing={entregas.cargando} onRefresh={entregas.cargar} />}
    >
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={[estilos.tarjeta, { flex: 1 }]}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: colores.texto }}>{lista.length}</Text>
          <Text style={estilos.suave}>entregas</Text>
        </View>
        <View style={[estilos.tarjeta, { flex: 1 }]}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: colores.verde }}>{personas}</Text>
          <Text style={estilos.suave}>personas atendidas</Text>
        </View>
      </View>
      <Error texto={entregas.error} />
      {!entregas.cargando && lista.length === 0 ? <Vacio texto="Todavía no hay entregas." /> : null}
      {lista.map((e) => {
        const abierto = abierta === e._id;
        return (
          <Pressable
            key={e._id}
            accessibilityRole="button"
            accessibilityState={{ expanded: abierto }}
            onPress={() => setAbierta(abierto ? undefined : e._id)}
            style={[estilos.tarjeta, { gap: 6 }]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="receipt-outline" size={20} color={colores.primario} />
              <Text style={{ flex: 1, fontWeight: '700', color: colores.texto }}>{e.codigo}</Text>
              <Ionicons name={abierto ? 'chevron-up' : 'chevron-down'} size={18} color={colores.suave} />
            </View>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colores.texto }}>{beneficiario(e.solicitudId)}</Text>
            <Text style={estilos.suave}>
              {fechaHora(e.fecha)}
              {e.personas ? ` · ${e.personas} personas` : ''}
            </Text>
            {abierto ? (
              <View style={{ gap: 4, marginTop: 6, borderTopWidth: 1, borderTopColor: colores.borde, paddingTop: 8 }}>
                {e.items.map((i, n) => (
                  <View key={n} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={estilos.texto}>
                      {i.productoId?.nombre} <Text style={estilos.suave}>({i.loteId?.codigo})</Text>
                    </Text>
                    <Text style={{ fontWeight: '700', color: colores.texto }}>
                      {i.cantidad} {i.productoId?.unidad}
                    </Text>
                  </View>
                ))}
                <Text style={[estilos.suave, { marginTop: 6 }]}>
                  Recibió {e.recibidoPor?.nombre}
                  {e.recibidoPor?.ci ? ` (CI ${e.recibidoPor.ci})` : ''} · entregó {e.responsableId?.nombre}
                </Text>
                {e.observaciones ? <Text style={estilos.suave}>{e.observaciones}</Text> : null}
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

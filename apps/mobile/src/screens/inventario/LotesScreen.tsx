import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pagina } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { diasPara, vencimiento } from '../../lib/formato';
import { Chips, colores, Error, estilos, Insignia, Vacio } from '../../ui';
import type { Navegar } from '../../navegacion';

export interface Lote {
  retenido?: boolean;
  tipoFecha?: string;
  loteFabricante?: string;
  _id: string;
  codigo: string;
  cantidad: number;
  disponible: number;
  vencimiento?: string;
  productoId?: { nombre: string; unidad: string };
  ubicacionId?: { nombre: string };
}

const FILTROS = [
  { _id: 'stock', nombre: 'Con stock' },
  { _id: 'vencer', nombre: 'Por vencer' },
  { _id: 'todos', nombre: 'Todos' },
];

export function LotesScreen({ ir }: { ir: Navegar }) {
  const lotes = usarCarga<Pagina<Lote>>('/lotes?activo=true&limit=100');
  const [filtro, setFiltro] = useState('stock');
  const [busqueda, setBusqueda] = useState('');

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (lotes.datos?.data ?? [])
      .filter((l) => (filtro === 'todos' ? true : l.disponible > 0))
      .filter((l) => (filtro === 'vencer' ? (diasPara(l.vencimiento) ?? 999) <= 30 : true))
      .filter((l) => !q || l.codigo.toLowerCase().includes(q) || (l.productoId?.nombre ?? '').toLowerCase().includes(q))
      .sort((a, b) => (a.vencimiento ?? '9999').localeCompare(b.vencimiento ?? '9999'));
  }, [lotes.datos, filtro, busqueda]);

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      refreshControl={<RefreshControl refreshing={lotes.cargando} onRefresh={lotes.cargar} />}
    >
      <View style={[estilos.input, { flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
        <Ionicons name="search" size={18} color={colores.suave} />
        <TextInput
          value={busqueda}
          onChangeText={setBusqueda}
          placeholder="Buscar por producto o código"
          placeholderTextColor="#9aa19c"
          style={{ flex: 1, fontSize: 16, color: colores.texto }}
          accessibilityLabel="Buscar lotes"
        />
      </View>
      <Chips opciones={FILTROS} valor={filtro} onChange={setFiltro} mostrar={(f) => f.nombre} />
      <Error texto={lotes.error} />
      {!lotes.cargando && visibles.length === 0 ? <Vacio texto="No hay lotes con este filtro." /> : null}
      {visibles.map((l) => {
        const v = vencimiento(l.vencimiento);
        return (
          <Pressable
            key={l._id}
            accessibilityRole="button"
            onPress={() => ir({ pantalla: 'lote', loteId: l._id })}
            style={({ pressed }) => [estilos.tarjeta, { gap: 6 }, pressed && { opacity: 0.8 }]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: colores.texto }}>{l.productoId?.nombre}</Text>
              <Text style={{ fontSize: 17, fontWeight: '800', color: l.disponible > 0 ? colores.verde : colores.suave }}>
                {l.disponible} {l.productoId?.unidad}
              </Text>
            </View>
            <Text style={estilos.suave}>
              {l.codigo} · {l.ubicacionId?.nombre}
            </Text>
            <Insignia texto={l.disponible > 0 ? v.texto : 'Sin stock'} color={l.disponible > 0 ? v.color : colores.suave} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

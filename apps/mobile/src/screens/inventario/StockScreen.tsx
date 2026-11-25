import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { api } from '../../lib/api';
import { colores, Error, estilos } from '../../ui';

interface Stock {
  productoId: string;
  nombre: string;
  unidad: string;
  disponible: number;
  lotes: number;
  proximoVencimiento?: string;
}

export function StockScreen() {
  const [stock, setStock] = useState<Stock[]>([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setStock(await api<Stock[]>('/lotes/stock'));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} />}
    >
      <Error texto={error} />
      {!cargando && stock.length === 0 ? <Text style={estilos.suave}>Todavía no hay stock.</Text> : null}
      {stock.map((s) => (
        <View key={s.productoId} style={[estilos.tarjeta, { flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colores.texto }}>{s.nombre}</Text>
            <Text style={estilos.suave}>
              {s.lotes} lote(s)
              {s.proximoVencimiento
                ? ` · vence ${new Date(s.proximoVencimiento).toLocaleDateString('es-BO', { timeZone: 'UTC' })}`
                : ''}
            </Text>
          </View>
          <Text style={{ fontSize: 18, fontWeight: '800', color: colores.verde }}>
            {s.disponible} {s.unidad}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

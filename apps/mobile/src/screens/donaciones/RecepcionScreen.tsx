import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { api, Pagina } from '../../lib/api';
import { Boton, colores, Error, estilos } from '../../ui';
import type { Navegar } from '../../navegacion';

interface Donacion {
  _id: string;
  fecha: string;
  punto: string;
  estado: string;
  donanteId?: { nombre: string };
  ubicacionId?: { nombre: string };
}

/** Lista de donaciones anunciadas o programadas, listas para recibir. */
export function RecepcionScreen({ ir }: { ir: Navegar }) {
  const [donaciones, setDonaciones] = useState<Donacion[]>([]);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const [a, p] = await Promise.all([
        api<Pagina<Donacion>>('/donaciones?estado=anunciada&activo=true&limit=50'),
        api<Pagina<Donacion>>('/donaciones?estado=programada&activo=true&limit=50'),
      ]);
      setDonaciones([...p.data, ...a.data]);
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
      <Boton texto="+ Nueva donación" onPress={() => ir({ pantalla: 'nuevaDonacion' })} />
      <Error texto={error} />
      {!cargando && donaciones.length === 0 ? (
        <Text style={estilos.suave}>No hay donaciones pendientes. Registra una nueva cuando llegue.</Text>
      ) : null}
      {donaciones.map((d) => (
        <Pressable
          key={d._id}
          accessibilityRole="button"
          onPress={() => ir({ pantalla: 'recibir', donacionId: d._id, donante: d.donanteId?.nombre ?? 'Donante' })}
          style={({ pressed }) => [estilos.tarjeta, pressed && { opacity: 0.8 }]}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colores.texto, flex: 1 }}>{d.donanteId?.nombre}</Text>
            <Text style={{ color: colores.naranja, fontWeight: '700' }}>{d.estado}</Text>
          </View>
          <Text style={estilos.suave}>
            {new Date(d.fecha).toLocaleDateString('es-BO', { timeZone: 'UTC' })} · {d.punto} · {d.ubicacionId?.nombre}
          </Text>
          <Text style={{ color: colores.verde, fontWeight: '600', marginTop: 4 }}>Recibir →</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

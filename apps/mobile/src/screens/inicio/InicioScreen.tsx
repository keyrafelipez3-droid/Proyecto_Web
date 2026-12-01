import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, UsuarioSesion } from '../../lib/api';
import { Boton, colores, Error, estilos } from '../../ui';
import type { Navegar } from '../../navegacion';

interface Resumen {
  donaciones: number;
  kgRecibidos: number;
  lotesActivos: number;
}

export function InicioScreen({ usuario, ir, salir }: { usuario: UsuarioSesion; ir: Navegar; salir: () => void }) {
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Resumen>('/informes/resumen').then(setResumen).catch((e) => setError(e.message));
  }, []);

  const opciones = [
    { titulo: 'Recibir donación', detalle: 'Pesar, registrar rechazos, tomar fotos y crear lotes', icono: 'download-outline' as const, destino: { pantalla: 'recepcion' } as const },
    { titulo: 'Nueva donación', detalle: 'Registrar una donación que llega sin aviso', icono: 'add-circle-outline' as const, destino: { pantalla: 'nuevaDonacion' } as const },
    { titulo: 'Stock', detalle: 'Cuánto hay de cada producto', icono: 'cube-outline' as const, destino: { pantalla: 'stock' } as const },
  ];

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <View>
        <Text style={estilos.titulo}>Hola, {usuario.nombre.split(' ')[0]}</Text>
        <Text style={estilos.suave}>Rol: {usuario.rol}</Text>
      </View>
      <Error texto={error} />
      {resumen ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {[
            { v: resumen.kgRecibidos, t: 'kg recibidos' },
            { v: resumen.donaciones, t: 'donaciones' },
            { v: resumen.lotesActivos, t: 'lotes' },
          ].map((x) => (
            <View key={x.t} style={[estilos.tarjeta, { flex: 1 }]}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: colores.verde }}>{x.v}</Text>
              <Text style={estilos.suave}>{x.t}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {opciones.map((o) => (
        <Pressable
          key={o.titulo}
          accessibilityRole="button"
          onPress={() => ir(o.destino)}
          style={({ pressed }) => [estilos.tarjeta, { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }, pressed && { opacity: 0.8 }]}
        >
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colores.primarioClaro, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={o.icono} size={26} color={colores.primario} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: colores.texto }}>{o.titulo}</Text>
            <Text style={estilos.suave}>{o.detalle}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colores.suave} />
        </Pressable>
      ))}
      <Boton texto="Cerrar sesión" secundario onPress={salir} />
    </ScrollView>
  );
}

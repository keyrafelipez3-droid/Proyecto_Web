import { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { api, Pagina } from '../../lib/api';
import { Boton, Chips, Error, estilos } from '../../ui';
import type { Navegar } from '../../navegacion';

interface Opcion {
  _id: string;
  nombre: string;
}

const PUNTOS = [
  { _id: 'bodega', nombre: 'Bodega' },
  { _id: 'recojo', nombre: 'Recojo' },
  { _id: 'acopio', nombre: 'Acopio' },
];

/** Registra una donación que llega sin aviso y pasa directo a recibirla. */
export function NuevaDonacionScreen({ ir }: { ir: Navegar }) {
  const [donantes, setDonantes] = useState<Opcion[]>([]);
  const [ubicaciones, setUbicaciones] = useState<Opcion[]>([]);
  const [donanteId, setDonanteId] = useState<string>();
  const [ubicacionId, setUbicacionId] = useState<string>();
  const [punto, setPunto] = useState('bodega');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api<Pagina<Opcion>>('/donantes?activo=true&limit=100').then((r) => setDonantes(r.data)).catch((e) => setError(e.message));
    api<Pagina<Opcion>>('/ubicaciones?activo=true&limit=100').then((r) => setUbicaciones(r.data)).catch((e) => setError(e.message));
  }, []);

  const guardar = async () => {
    if (!donanteId || !ubicacionId) {
      setError('Elige el donante y la ubicación');
      return;
    }
    setGuardando(true);
    setError('');
    try {
      const d = await api<{ _id: string }>('/donaciones', {
        method: 'POST',
        body: { donanteId, ubicacionId, punto, fecha: new Date().toLocaleDateString('en-CA'), estado: 'programada' },
      });
      ir({ pantalla: 'recibir', donacionId: d._id, donante: donantes.find((x) => x._id === donanteId)?.nombre ?? '' });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
      <Text style={estilos.subtitulo}>Donante</Text>
      <Chips opciones={donantes} valor={donanteId} onChange={setDonanteId} mostrar={(d) => d.nombre} />
      <Text style={estilos.subtitulo}>Punto de recepción</Text>
      <Chips opciones={PUNTOS} valor={punto} onChange={setPunto} mostrar={(p) => p.nombre} />
      <Text style={estilos.subtitulo}>Ubicación</Text>
      <Chips opciones={ubicaciones} valor={ubicacionId} onChange={setUbicacionId} mostrar={(u) => u.nombre} />
      <Error texto={error} />
      <Boton texto="Continuar a la recepción" onPress={guardar} cargando={guardando} />
    </ScrollView>
  );
}

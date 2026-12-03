import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { Boton, Campo, Chips, colores, Error, estilos } from '../../ui';
import type { Navegar } from '../../navegacion';

interface Punto {
  _id: string;
  nombre: string;
  tipo: 'bodega' | 'acopio';
}

const COMO = [
  { _id: 'bodega', nombre: 'La llevo a una bodega' },
  { _id: 'recojo', nombre: 'Que pasen a recogerla' },
  { _id: 'acopio', nombre: 'La dejo en un punto de acopio' },
];

const diaBolivia = (n: number) => new Date(Date.now() - 4 * 3600000 + n * 86400000).toISOString().slice(0, 10);

const DIAS = Array.from({ length: 7 }, (_, n) => {
  const v = diaBolivia(n);
  const nombre = n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : new Date(`${v}T12:00:00Z`).toLocaleDateString('es-BO', { weekday: 'short', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
  return { _id: v, nombre };
});

export function DonarScreen({ ir, avisar }: { ir: Navegar; avisar: (m: string) => void }) {
  const [puntos, setPuntos] = useState<Punto[]>([]);
  const [que, setQue] = useState('');
  const [peso, setPeso] = useState('');
  const [punto, setPunto] = useState('bodega');
  const [lugar, setLugar] = useState<string>();
  const [fecha, setFecha] = useState(DIAS[0]._id);
  const [tocado, setTocado] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api<Punto[]>('/mi/donante/puntos').then(setPuntos).catch((e) => setError((e as Error).message));
  }, []);

  const visibles = puntos.filter((p) => (punto === 'acopio' ? p.tipo === 'acopio' : p.tipo === 'bodega'));

  useEffect(() => {
    if (!visibles.some((p) => p._id === lugar)) setLugar(visibles[0]?._id);
  }, [punto, puntos]);

  const errQue = tocado && !que.trim() ? 'Cuéntanos qué vas a donar' : '';
  const errPeso = peso && !(Number(peso.replace(',', '.')) > 0) ? 'El peso debe ser mayor a cero' : '';

  const enviar = async () => {
    setTocado(true);
    if (!que.trim() || errPeso) return;
    if (!lugar) {
      setError(punto === 'acopio' ? 'Todavía no hay puntos de acopio abiertos, elige otra opción' : 'Elige el lugar');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await api('/mi/donante/donaciones', {
        method: 'POST',
        body: { punto, ubicacionId: lugar, fecha, observaciones: que.trim(), ...(peso ? { pesoKg: Number(peso.replace(',', '.')) } : {}) },
      });
      avisar('¡Gracias! Tu donación quedó anunciada');
      ir({ pantalla: 'inicio' });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Ionicons name="heart-circle" size={32} color={colores.primario} />
        <Text style={[estilos.suave, { flex: 1 }]}>Cuéntanos qué quieres donar y cuándo. El Banco la revisa y la pesa al recibirla.</Text>
      </View>
      <Campo
        etiqueta="¿Qué vas a donar? *"
        value={que}
        onChangeText={setQue}
        onBlur={() => setTocado(true)}
        error={errQue}
        multiline
        maxLength={500}
        placeholder="Por ejemplo: 6 bolsas de arroz y 20 latas de atún"
        style={{ minHeight: 80, textAlignVertical: 'top' }}
      />
      <Campo etiqueta="Peso aproximado (kg)" value={peso} onChangeText={setPeso} keyboardType="decimal-pad" placeholder="Si no lo sabes, déjalo vacío" error={errPeso} />
      <Text style={estilos.subtitulo}>¿Cómo llega?</Text>
      <Chips opciones={COMO} valor={punto} onChange={setPunto} mostrar={(c) => c.nombre} />
      <Text style={estilos.subtitulo}>{punto === 'acopio' ? 'Punto de acopio' : punto === 'recojo' ? 'Bodega que la recibe' : 'Bodega'}</Text>
      {visibles.length ? (
        <Chips opciones={visibles} valor={lugar} onChange={setLugar} mostrar={(p) => p.nombre} />
      ) : (
        <Text style={estilos.suave}>No hay lugares disponibles para esta opción.</Text>
      )}
      <Text style={estilos.subtitulo}>{punto === 'recojo' ? '¿Desde qué día pueden recogerla?' : '¿Qué día la llevas?'}</Text>
      <Chips opciones={DIAS} valor={fecha} onChange={setFecha} mostrar={(d) => d.nombre} />
      <Error texto={error} />
      <Boton texto="Anunciar donación" onPress={enviar} cargando={enviando} />
    </ScrollView>
  );
}

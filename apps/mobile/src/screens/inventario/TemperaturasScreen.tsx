import { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { api, GuardadoSinConexion } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { Boton, Campo, Chips, colores, Error, estilos, Insignia } from '../../ui';

interface Camara {
  ubicacionId: string;
  nombre: string;
  conservacion: string;
  rango: string;
  ultimo?: { valor: number; fecha: string; fueraDeRango: boolean } | null;
}

const fueraDeRango = (conservacion: string, v: number) => (conservacion === 'congelado' ? v > -18 : v < 0 || v > 5);

/** Cadena de frío: anotar la temperatura de cada cámara o congelador (mañana y tarde). */
export function TemperaturasScreen({ avisar }: { avisar: (titulo: string, detalle?: string) => void }) {
  const estado = usarCarga<Camara[]>('/temperaturas/estado');
  const [camara, setCamara] = useState<string>();
  const [valor, setValor] = useState('');
  const [accion, setAccion] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const elegida = estado.datos?.find((c) => c.ubicacionId === camara);
  const n = Number(valor.replace(',', '.'));
  const malo = elegida && valor !== '' && !Number.isNaN(n) && fueraDeRango(elegida.conservacion, n);

  const guardar = async () => {
    setError('');
    if (!camara) return setError('Elige la cámara o el congelador.');
    if (valor === '' || Number.isNaN(n)) return setError('Escribe la temperatura en °C.');
    if (malo && accion.trim().length < 5) return setError('Está fuera de rango: escribe qué se hizo.');
    setGuardando(true);
    try {
      await api('/temperaturas', {
        method: 'POST',
        body: { ubicacionId: camara, valor: n, ...(accion.trim() ? { accion: accion.trim() } : {}) },
        sinConexion: `Temperatura ${n} °C en ${elegida?.nombre ?? 'cámara'}`,
      });
      avisar('Temperatura anotada', malo ? 'Fuera de rango: la coordinación recibió un aviso.' : `${n} °C en ${elegida?.nombre}`);
      setValor('');
      setAccion('');
      estado.cargar();
    } catch (e) {
      if (e instanceof GuardadoSinConexion) {
        avisar('Guardada sin señal', e.message);
        setValor('');
        setAccion('');
      } else setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={estado.cargando} onRefresh={estado.cargar} />}
    >
      <Text style={estilos.suave}>Refrigerado: de 0 a 5 °C. Congelado: -18 °C o menos. Anota al abrir y al cerrar la bodega.</Text>
      {(estado.datos ?? []).map((c) => (
        <View key={c.ubicacionId} style={[estilos.tarjeta, { gap: 4, borderLeftWidth: 5, borderLeftColor: c.ultimo?.fueraDeRango ? colores.peligro : colores.verde }]}>
          <Text style={estilos.subtitulo}>{c.nombre}</Text>
          <Text style={estilos.suave}>Rango {c.rango}</Text>
          {c.ultimo ? (
            <Text style={estilos.texto}>
              Último: {c.ultimo.valor} °C · {new Date(c.ultimo.fecha).toLocaleString('es-BO')}
            </Text>
          ) : (
            <Insignia texto="Sin registro" color={colores.naranja} />
          )}
        </View>
      ))}
      {estado.datos?.length === 0 ? <Text style={estilos.suave}>No hay cámaras frías registradas.</Text> : null}
      <Text style={estilos.subtitulo}>Nueva medición</Text>
      <Chips opciones={(estado.datos ?? []).map((c) => ({ _id: c.ubicacionId, nombre: c.nombre }))} valor={camara} onChange={setCamara} mostrar={(c) => c.nombre} />
      <Campo etiqueta="Temperatura (°C)" value={valor} onChangeText={setValor} keyboardType="numbers-and-punctuation" placeholder="Ej.: 3.5" />
      {malo ? (
        <Campo etiqueta="Fuera de rango: ¿qué se hizo?" value={accion} onChangeText={setAccion} placeholder="Ej.: se cerró la puerta y se movió la leche" multiline />
      ) : null}
      <Error texto={error || estado.error} />
      <Boton texto="Guardar" onPress={guardar} cargando={guardando} />
    </ScrollView>
  );
}

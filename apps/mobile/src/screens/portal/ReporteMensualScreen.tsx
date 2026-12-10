import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { api, GuardadoSinConexion } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { Boton, Campo, Error, estilos } from '../../ui';

const mesAnterior = () => {
  const d = new Date(Date.now() - 4 * 3600000);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - 1);
  return d.toISOString().slice(0, 7);
};

const EDADES: [string, string][] = [
  ['ninos', 'Niñas y niños (0 a 11)'],
  ['adolescentes', 'Adolescentes (12 a 17)'],
  ['adultos', 'Adultos (18 a 59)'],
  ['adultosMayores', 'Adultos mayores (60+)'],
];

/** La organización informa cuántas personas distintas atendió el mes anterior (antes del día 10). */
export function ReporteMensualScreen({ avisar }: { avisar: (titulo: string, detalle?: string) => void }) {
  const enviados = usarCarga<{ _id: string; mes: string; personas: number; raciones?: number }[]>('/mi/organizacion/reportes');
  const [v, setV] = useState<Record<string, string>>({ mes: mesAnterior() });
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const n = (k: string) => (v[k] ? Number(v[k]) : undefined);

  const enviar = async () => {
    setError('');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(v.mes ?? '')) return setError('El mes debe escribirse como 2026-11');
    const personas = n('personas');
    if (personas === undefined || !Number.isInteger(personas) || personas < 0) return setError('Escribe cuántas personas distintas atendieron');
    const edades = EDADES.reduce((s, [k]) => s + (n(k) ?? 0), 0);
    if (edades > 0 && edades !== personas) return setError(`Por edades suman ${edades} y el total es ${personas}: deben ser iguales`);
    const cuerpo: Record<string, unknown> = { mes: v.mes, personas };
    for (const k of ['raciones', 'mujeres', 'hombres', ...EDADES.map((e) => e[0])]) if (n(k) !== undefined) cuerpo[k] = n(k);
    setGuardando(true);
    try {
      await api('/mi/organizacion/reportes', { method: 'POST', body: cuerpo, sinConexion: `Informe de ${v.mes}: ${personas} personas` });
      avisar('Informe enviado', `Mes ${v.mes}: ${personas} personas. ¡Gracias!`);
      enviados.cargar();
    } catch (e) {
      if (e instanceof GuardadoSinConexion) avisar('Guardado sin señal', e.message);
      else setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const numero = (k: string, etiqueta: string) => (
    <Campo key={k} etiqueta={etiqueta} value={v[k] ?? ''} onChangeText={(t) => setV({ ...v, [k]: t.replace(/\D/g, '') })} keyboardType="number-pad" />
  );

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Text style={estilos.suave}>Cuenta a cada persona una sola vez en el mes, aunque haya venido varios días. Si te equivocas, envía otra vez el mismo mes.</Text>
      <Campo etiqueta="Mes (AAAA-MM)" value={v.mes} onChangeText={(t) => setV({ ...v, mes: t })} placeholder="2026-11" />
      {numero('personas', 'Personas distintas atendidas')}
      {numero('raciones', 'Raciones, platos o canastas')}
      <Text style={estilos.subtitulo}>Por edad (opcional)</Text>
      {EDADES.map(([k, t]) => numero(k, t))}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {numero('mujeres', 'Mujeres')}
        {numero('hombres', 'Hombres')}
      </View>
      <Error texto={error} />
      <Boton texto="Enviar informe" onPress={enviar} cargando={guardando} />
      <Text style={estilos.subtitulo}>Informes enviados</Text>
      {(enviados.datos ?? []).map((r) => (
        <Text key={r._id} style={estilos.texto}>
          {r.mes}: {r.personas} personas{r.raciones ? ` · ${r.raciones} raciones` : ''}
        </Text>
      ))}
    </ScrollView>
  );
}

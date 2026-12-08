import { useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { api, GuardadoSinConexion, Pagina } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { Boton, Campo, Chips, Error, estilos } from '../../ui';
import type { Navegar } from '../../navegacion';

const TIPOS = [
  { _id: 'merma', nombre: 'Merma', ayuda: 'Producto dañado o perdido. Resta del disponible.' },
  { _id: 'ajuste', nombre: 'Ajuste', ayuda: 'Corrige una diferencia del conteo. Usa un número negativo para restar.' },
  { _id: 'traslado', nombre: 'Traslado', ayuda: 'Mueve el lote completo a otra ubicación.' },
];

export function MovimientoScreen({
  loteId,
  codigo,
  ir,
  avisar,
}: {
  loteId: string;
  codigo: string;
  ir: Navegar;
  avisar: (titulo: string, detalle?: string) => void;
}) {
  const ubicaciones = usarCarga<Pagina<{ _id: string; nombre: string }>>('/ubicaciones?activo=true', true);
  const [tipo, setTipo] = useState('merma');
  const [cantidad, setCantidad] = useState('');
  const [motivo, setMotivo] = useState('');
  const [destino, setDestino] = useState<string>();
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const guardar = async () => {
    const n = Number(cantidad.replace(',', '.'));
    if (tipo === 'traslado' && !destino) return setError('Elige a qué ubicación se traslada.');
    if (tipo !== 'traslado' && (!cantidad || Number.isNaN(n) || n === 0)) return setError('Escribe una cantidad válida.');
    if (tipo !== 'ajuste' && tipo !== 'traslado' && n < 0) return setError('La cantidad debe ser mayor a cero.');
    if ((tipo === 'merma' || tipo === 'ajuste') && motivo.trim().length < 3) return setError('Explica el motivo.');
    setGuardando(true);
    setError('');
    try {
      await api('/movimientos', {
        method: 'POST',
        body:
          tipo === 'traslado'
            ? { loteId, tipo, ubicacionDestinoId: destino, ...(motivo.trim() ? { motivo: motivo.trim() } : {}) }
            : { loteId, tipo, cantidad: n, ...(motivo.trim() ? { motivo: motivo.trim() } : {}) },
        sinConexion: `${TIPOS.find((t) => t._id === tipo)?.nombre} en el lote ${codigo}`,
      });
      avisar('Movimiento registrado', `${TIPOS.find((t) => t._id === tipo)?.nombre} en el lote ${codigo}`);
      ir({ pantalla: 'lote', loteId });
    } catch (e) {
      if (e instanceof GuardadoSinConexion) {
        avisar('Guardado sin señal', e.message);
        ir({ pantalla: 'lote', loteId });
        return;
      }
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Text style={estilos.suave}>Lote {codigo}</Text>
      <Text style={estilos.subtitulo}>Movimiento interno del lote</Text>
      <Text style={estilos.suave}>Las entregas a beneficiarios se registran como Entregas asociadas a solicitudes aprobadas; no se descuentan aquí.</Text>
      <Chips opciones={TIPOS} valor={tipo} onChange={setTipo} mostrar={(t) => t.nombre} />
      <Text style={estilos.suave}>{TIPOS.find((t) => t._id === tipo)?.ayuda}</Text>
      {tipo === 'traslado' ? (
        <>
          <Text style={estilos.subtitulo}>Nueva ubicación</Text>
          <Chips opciones={ubicaciones.datos?.data ?? []} valor={destino} onChange={setDestino} mostrar={(u) => u.nombre} />
        </>
      ) : (
        <Campo etiqueta="Cantidad" value={cantidad} onChangeText={setCantidad} keyboardType="numbers-and-punctuation" placeholder="Ej.: 3" />
      )}
      <Campo
        etiqueta={tipo === 'merma' || tipo === 'ajuste' ? 'Motivo (obligatorio)' : 'Motivo (opcional)'}
        value={motivo}
        onChangeText={setMotivo}
        placeholder="Ej.: fruta golpeada en el transporte"
      />
      <Error texto={error || ubicaciones.error} />
      <Boton texto="Guardar movimiento" onPress={guardar} cargando={guardando} />
    </ScrollView>
  );
}

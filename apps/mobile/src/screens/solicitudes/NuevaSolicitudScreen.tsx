import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { api, Pagina } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { Boton, Campo, Chips, colores, Error, estilos } from '../../ui';
import type { Navegar } from '../../navegacion';

interface Producto {
  _id: string;
  nombre: string;
  unidad: string;
}

const PRIORIDADES = [
  { _id: 'baja', nombre: 'Baja' },
  { _id: 'media', nombre: 'Media' },
  { _id: 'alta', nombre: 'Alta' },
];

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function NuevaSolicitudScreen({ ir, avisar }: { ir: Navegar; avisar: (titulo: string, detalle?: string) => void }) {
  const productos = usarCarga<Pagina<Producto>>('/productos?activo=true&limit=100');
  const [cantidades, setCantidades] = useState<Record<string, string>>({});
  const [prioridad, setPrioridad] = useState('media');
  const [fechaRequerida, setFechaRequerida] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const guardar = async () => {
    const elegidos = Object.entries(cantidades)
      .map(([productoId, v]) => ({ productoId, cantidad: Number(v.replace(',', '.')) }))
      .filter((p) => p.cantidad > 0);
    if (elegidos.length === 0) return setError('Escribe la cantidad de al menos un producto.');
    if (elegidos.some((p) => Number.isNaN(p.cantidad))) return setError('Revisa las cantidades: solo números.');
    if (fechaRequerida && !FECHA.test(fechaRequerida)) return setError('La fecha debe tener el formato AAAA-MM-DD.');
    if (fechaRequerida && fechaRequerida < new Date().toLocaleDateString('en-CA')) return setError('La fecha no puede ser pasada.');
    setGuardando(true);
    setError('');
    try {
      await api('/solicitudes', {
        method: 'POST',
        body: {
          productos: elegidos,
          prioridad,
          ...(fechaRequerida ? { fechaRequerida } : {}),
          ...(observaciones.trim() ? { observaciones: observaciones.trim() } : {}),
        },
      });
      avisar('Solicitud enviada', 'El Banco la revisará y te avisará cuando esté aprobada.');
      ir({ pantalla: 'inicio' });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Text style={estilos.suave}>Escribe cuánto necesitas de cada producto. Deja vacío lo que no necesitas.</Text>
      <View style={[estilos.tarjeta, { gap: 0, paddingVertical: 4 }]}>
        {(productos.datos?.data ?? []).map((p, i, arr) => (
          <View
            key={p._id}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingVertical: 8,
              borderBottomWidth: i === arr.length - 1 ? 0 : 1,
              borderBottomColor: colores.borde,
            }}
          >
            <Text style={{ flex: 1, fontSize: 15, color: colores.texto }}>{p.nombre}</Text>
            <TextInput
              value={cantidades[p._id] ?? ''}
              onChangeText={(v) => setCantidades((c) => ({ ...c, [p._id]: v }))}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor="#9aa19c"
              accessibilityLabel={`Cantidad de ${p.nombre}`}
              style={[estilos.input, { width: 80, textAlign: 'right', minHeight: 40, paddingVertical: 6 }]}
            />
            <Text style={[estilos.suave, { width: 56 }]}>{p.unidad}</Text>
          </View>
        ))}
      </View>
      <Text style={estilos.subtitulo}>Prioridad</Text>
      <Chips opciones={PRIORIDADES} valor={prioridad} onChange={setPrioridad} mostrar={(x) => x.nombre} />
      <Campo etiqueta="¿Para cuándo lo necesitas? (opcional, AAAA-MM-DD)" value={fechaRequerida} onChangeText={setFechaRequerida} placeholder="2026-12-15" />
      <Campo etiqueta="Observaciones (opcional)" value={observaciones} onChangeText={setObservaciones} multiline placeholder="Ej.: para la merienda navideña" />
      <Error texto={error || productos.error} />
      <Boton texto="Enviar solicitud" onPress={guardar} cargando={guardando} />
    </ScrollView>
  );
}

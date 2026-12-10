import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { api, apiTodas, GuardadoSinConexion, Pagina } from '../../lib/api';
import { Evidencia, Evidencias } from '../../componentes/Evidencias';
import { Boton, Campo, Chips, colores, Error, estilos } from '../../ui';
import type { Navegar } from '../../navegacion';

interface Producto {
  _id: string;
  nombre: string;
  unidad: string;
  categoriaId?: { requiereFrio?: boolean };
}
interface Ubicacion {
  _id: string;
  nombre: string;
  conservacion: string;
}
interface FilaLote {
  productoId?: string;
  cantidad: string;
  vencimiento: string;
  ubicacionId?: string;
  /** "Consumir preferentemente antes de": pasada la fecha se puede entregar si está en buen estado. */
  preferente?: boolean;
  loteFabricante?: string;
  temperatura?: string;
}
const TIPOS_FECHA = [
  { _id: 'vence', nombre: 'Vence el' },
  { _id: 'preferente', nombre: 'Consumir pref. antes de' },
];
interface FilaRechazo {
  productoId?: string;
  cantidad: string;
  motivo: string;
}
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function RecibirScreen({
  donacionId,
  donante,
  ir,
  avisar,
}: {
  donacionId: string;
  donante: string;
  ir: Navegar;
  avisar: (titulo: string, detalle?: string) => void;
}) {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [frias, setFrias] = useState<Ubicacion[]>([]);
  const [peso, setPeso] = useState('');
  const [lotes, setLotes] = useState<FilaLote[]>([{ cantidad: '', vencimiento: '' }]);
  const [rechazos, setRechazos] = useState<FilaRechazo[]>([]);
  const [fotos, setFotos] = useState<Evidencia[]>([]);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    apiTodas<Producto>('/productos?activo=true')
      .then((r) => setProductos(r.data))
      .catch((e) => setError(e.message));
    apiTodas<Ubicacion>('/ubicaciones?activo=true')
      .then((r) => setFrias(r.data.filter((u) => u.conservacion !== 'ambiente')))
      .catch(() => undefined);
  }, []);

  const requiereFrio = (id?: string) => Boolean(productos.find((p) => p._id === id)?.categoriaId?.requiereFrio);

  const guardar = async () => {
    setError('');
    const lotesValidos = lotes.filter((l) => l.productoId && Number(l.cantidad) > 0);
    const rechazosValidos = rechazos.filter((r) => r.productoId && Number(r.cantidad) > 0);
    if (lotesValidos.some((l) => requiereFrio(l.productoId) && !l.ubicacionId)) {
      setError('Los productos que requieren frío necesitan una ubicación refrigerada o congelada');
      return;
    }
    const hoyStr = new Date().toLocaleDateString('en-CA');
    if (lotesValidos.some((l) => requiereFrio(l.productoId) && (!l.temperatura || Number.isNaN(Number(l.temperatura.replace(',', '.')))))) {
      setError('Mide con el termómetro y escribe la temperatura de los productos fríos');
      return;
    }
    if (lotesValidos.some((l) => l.vencimiento && l.vencimiento < hoyStr && !l.preferente)) {
      setError('Hay un producto vencido: regístralo como rechazado');
      return;
    }
    if (lotes.some((l) => l.vencimiento && !FECHA.test(l.vencimiento))) {
      setError('Escribe el vencimiento como AAAA-MM-DD (por ejemplo 2027-06-30)');
      return;
    }
    if (rechazosValidos.some((r) => !r.motivo.trim())) {
      setError('Cada producto rechazado necesita un motivo');
      return;
    }
    if (lotesValidos.length === 0 && rechazosValidos.length === 0) {
      setError('Agrega al menos un producto recibido o rechazado');
      return;
    }
    const pesoNum = Number(peso.replace(',', '.'));
    if (lotesValidos.length > 0 && !(pesoNum > 0)) {
      setError('Escribe el peso total recibido en kg');
      return;
    }
    if (fotos.some((f) => f.subiendo)) {
      setError('Espera a que terminen de subir las evidencias');
      return;
    }
    setGuardando(true);
    try {
      const r = await api<{ lotes: { codigo: string }[] }>(`/donaciones/${donacionId}/recibir`, {
        method: 'POST',
        body: {
          pesoKg: peso ? pesoNum : undefined,
          lotes: lotesValidos.map((l) => ({
            productoId: l.productoId,
            cantidad: Number(l.cantidad),
            vencimiento: l.vencimiento || undefined,
            tipoFecha: l.preferente ? 'consumo_preferente' : 'vencimiento',
            loteFabricante: l.loteFabricante?.trim() || undefined,
            temperaturaRecepcion: requiereFrio(l.productoId) && l.temperatura ? Number(l.temperatura.replace(',', '.')) : undefined,
            ubicacionId: requiereFrio(l.productoId) ? l.ubicacionId : undefined,
          })),
          rechazos: rechazosValidos.map((x) => ({ productoId: x.productoId, cantidad: Number(x.cantidad), motivo: x.motivo.trim() })),
          archivos: fotos.filter((f) => f.id).map((f) => f.id),
        },
        sinConexion: `Recepción de la donación de ${donante}`,
      });
      avisar(
        'Donación recibida',
        r.lotes.length ? `Lotes creados: ${r.lotes.map((l) => l.codigo).join(', ')}` : 'Todo fue rechazado: no entró nada al inventario.',
      );
      ir({ pantalla: 'recepcion' });
    } catch (e) {
      if (e instanceof GuardadoSinConexion) {
        avisar('Recepción guardada sin señal', 'Se enviará sola cuando vuelva la conexión. Los lotes se crean en ese momento.');
        ir({ pantalla: 'recepcion' });
        return;
      }
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const unidad = (id?: string) => productos.find((p) => p._id === id)?.unidad ?? '';

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Text style={estilos.titulo}>{donante}</Text>
      <Campo etiqueta="Peso total (kg)" value={peso} onChangeText={setPeso} keyboardType="decimal-pad" placeholder="0" />

      <Text style={estilos.subtitulo}>Productos aceptados</Text>
      <Text style={estilos.suave}>Cada producto crea un lote en el inventario.</Text>
      {lotes.map((l, i) => (
        <View key={i} style={[estilos.tarjeta, { gap: 10 }]}>
          <Chips
            opciones={productos}
            valor={l.productoId}
            onChange={(id) => setLotes((ls) => ls.map((x, j) => (j === i ? { ...x, productoId: id } : x)))}
            mostrar={(p) => p.nombre}
          />
          <View style={estilos.fila}>
            <Campo
              etiqueta={`Cantidad ${unidad(l.productoId) ? `(${unidad(l.productoId)})` : ''}`}
              value={l.cantidad}
              keyboardType="decimal-pad"
              onChangeText={(t) => setLotes((ls) => ls.map((x, j) => (j === i ? { ...x, cantidad: t } : x)))}
            />
            <Campo
              etiqueta="Fecha (AAAA-MM-DD)"
              value={l.vencimiento}
              placeholder="2027-06-30"
              onChangeText={(t) => setLotes((ls) => ls.map((x, j) => (j === i ? { ...x, vencimiento: t } : x)))}
            />
          </View>
          <Chips
            opciones={TIPOS_FECHA}
            valor={l.preferente ? 'preferente' : 'vence'}
            onChange={(id) => setLotes((ls) => ls.map((x, j) => (j === i ? { ...x, preferente: id === 'preferente' } : x)))}
            mostrar={(t) => t.nombre}
          />
          <Campo
            etiqueta="Lote del fabricante (opcional)"
            value={l.loteFabricante ?? ''}
            placeholder="Impreso en el envase, ej. L2611A"
            autoCapitalize="characters"
            onChangeText={(t) => setLotes((ls) => ls.map((x, j) => (j === i ? { ...x, loteFabricante: t } : x)))}
          />
          {requiereFrio(l.productoId) ? (
            <Campo
              etiqueta="Temperatura al recibir (°C)"
              value={l.temperatura ?? ''}
              placeholder="0 a 5 °C refrigerado, -18 °C congelado"
              keyboardType="numbers-and-punctuation"
              onChangeText={(t) => setLotes((ls) => ls.map((x, j) => (j === i ? { ...x, temperatura: t } : x)))}
            />
          ) : null}
          {requiereFrio(l.productoId) ? (
            <View style={{ gap: 6 }}>
              <Text style={estilos.etiqueta}>Requiere frío: ¿dónde se guarda?</Text>
              <Chips
                opciones={frias}
                valor={l.ubicacionId}
                onChange={(id) => setLotes((ls) => ls.map((x, j) => (j === i ? { ...x, ubicacionId: id } : x)))}
                mostrar={(u) => `${u.nombre} (${u.conservacion})`}
              />
            </View>
          ) : null}
          <Pressable accessibilityRole="button" onPress={() => setLotes((ls) => ls.filter((_, j) => j !== i))}>
            <Text style={{ color: colores.peligro, paddingVertical: 6 }}>Quitar</Text>
          </Pressable>
        </View>
      ))}
      <Boton texto="+ Agregar producto aceptado" secundario onPress={() => setLotes((ls) => [...ls, { cantidad: '', vencimiento: '' }])} />

      <Text style={estilos.subtitulo}>Productos rechazados</Text>
      <Text style={estilos.suave}>No entran al inventario.</Text>
      {rechazos.map((r, i) => (
        <View key={i} style={[estilos.tarjeta, { gap: 10 }]}>
          <Chips
            opciones={productos}
            valor={r.productoId}
            onChange={(id) => setRechazos((rs) => rs.map((x, j) => (j === i ? { ...x, productoId: id } : x)))}
            mostrar={(p) => p.nombre}
          />
          <View style={estilos.fila}>
            <Campo
              etiqueta="Cantidad"
              value={r.cantidad}
              keyboardType="decimal-pad"
              onChangeText={(t) => setRechazos((rs) => rs.map((x, j) => (j === i ? { ...x, cantidad: t } : x)))}
            />
            <Campo
              etiqueta="Motivo"
              value={r.motivo}
              placeholder="Vencido, envase roto…"
              onChangeText={(t) => setRechazos((rs) => rs.map((x, j) => (j === i ? { ...x, motivo: t } : x)))}
            />
          </View>
          <Pressable accessibilityRole="button" onPress={() => setRechazos((rs) => rs.filter((_, j) => j !== i))}>
            <Text style={{ color: colores.peligro, paddingVertical: 6 }}>Quitar</Text>
          </Pressable>
        </View>
      ))}
      <Boton texto="+ Agregar producto rechazado" secundario onPress={() => setRechazos((rs) => [...rs, { cantidad: '', motivo: '' }])} />

      <Evidencias tabla="donaciones" titulo="Fotos, videos y planillas de la recepción" onCambio={setFotos} />

      <Error texto={error} />
      <Boton texto="Guardar recepción" onPress={guardar} cargando={guardando} />
    </ScrollView>
  );
}

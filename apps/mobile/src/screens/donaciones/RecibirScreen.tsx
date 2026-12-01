import { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api, Pagina, subirFoto } from '../../lib/api';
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
}
interface FilaRechazo {
  productoId?: string;
  cantidad: string;
  motivo: string;
}
interface Foto {
  uri: string;
  id?: string;
  subiendo: boolean;
  error?: string;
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
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api<Pagina<Producto>>('/productos?activo=true&limit=100')
      .then((r) => setProductos(r.data))
      .catch((e) => setError(e.message));
    api<Pagina<Ubicacion>>('/ubicaciones?activo=true&limit=100')
      .then((r) => setFrias(r.data.filter((u) => u.conservacion !== 'ambiente')))
      .catch(() => undefined);
  }, []);

  const requiereFrio = (id?: string) => Boolean(productos.find((p) => p._id === id)?.categoriaId?.requiereFrio);

  const tomarFoto = async () => {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert('Permiso de cámara', 'Activa el permiso de cámara para tomar fotos de la recepción.');
      return;
    }
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 0.6 });
    if (r.canceled || !r.assets[0]) return;
    const asset = r.assets[0];
    const nueva: Foto = { uri: asset.uri, subiendo: true };
    setFotos((f) => [...f, nueva]);
    try {
      const subida = await subirFoto(asset.uri, 'donaciones', asset.mimeType ?? 'image/jpeg');
      setFotos((f) => f.map((x) => (x.uri === asset.uri ? { ...x, id: subida._id, subiendo: false } : x)));
    } catch (e) {
      setFotos((f) => f.map((x) => (x.uri === asset.uri ? { ...x, subiendo: false, error: (e as Error).message } : x)));
    }
  };

  const guardar = async () => {
    setError('');
    const lotesValidos = lotes.filter((l) => l.productoId && Number(l.cantidad) > 0);
    const rechazosValidos = rechazos.filter((r) => r.productoId && Number(r.cantidad) > 0);
    if (lotesValidos.some((l) => requiereFrio(l.productoId) && !l.ubicacionId)) {
      setError('Los productos que requieren frío necesitan una ubicación refrigerada o congelada');
      return;
    }
    const hoyStr = new Date().toLocaleDateString('en-CA');
    if (lotesValidos.some((l) => l.vencimiento && l.vencimiento < hoyStr)) {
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
      setError('Espera a que terminen de subir las fotos');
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
            ubicacionId: requiereFrio(l.productoId) ? l.ubicacionId : undefined,
          })),
          rechazos: rechazosValidos.map((x) => ({ productoId: x.productoId, cantidad: Number(x.cantidad), motivo: x.motivo.trim() })),
          archivos: fotos.filter((f) => f.id).map((f) => f.id),
        },
      });
      avisar(
        'Donación recibida',
        r.lotes.length ? `Lotes creados: ${r.lotes.map((l) => l.codigo).join(', ')}` : 'Todo fue rechazado: no entró nada al inventario.',
      );
      ir({ pantalla: 'recepcion' });
    } catch (e) {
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
              etiqueta="Vence (AAAA-MM-DD)"
              value={l.vencimiento}
              placeholder="2027-06-30"
              onChangeText={(t) => setLotes((ls) => ls.map((x, j) => (j === i ? { ...x, vencimiento: t } : x)))}
            />
          </View>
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

      <Text style={estilos.subtitulo}>Fotos de la recepción</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {fotos.map((f) => (
          <View key={f.uri} style={{ alignItems: 'center', gap: 2 }}>
            <Image source={{ uri: f.uri }} style={{ width: 90, height: 90, borderRadius: 8 }} accessibilityLabel="Foto de la recepción" />
            <Text style={[estilos.suave, f.error && { color: colores.peligro }]}>
              {f.subiendo ? 'Subiendo…' : f.error ? 'Error' : 'Subida ✓'}
            </Text>
          </View>
        ))}
      </View>
      {fotos.find((f) => f.error) ? <Error texto={fotos.find((f) => f.error)?.error} /> : null}
      <Boton texto="Tomar foto" secundario onPress={tomarFoto} />

      <Error texto={error} />
      <Boton texto="Guardar recepción" onPress={guardar} cargando={guardando} />
    </ScrollView>
  );
}

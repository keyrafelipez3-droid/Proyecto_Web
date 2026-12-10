import { useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { api } from '../../lib/api';
import { Boton, Campo, colores, Error, estilos } from '../../ui';
import type { Navegar } from '../../navegacion';

/** Lee la etiqueta QR de una caja ("BAB-LOTE:<código>") y abre la historia de ese lote. */
export function EscanearScreen({ ir }: { ir: Navegar }) {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [error, setError] = useState('');
  const [codigo, setCodigo] = useState('');
  const [buscando, setBuscando] = useState(false);
  const leido = useRef(false);

  const abrir = async (texto: string) => {
    const limpio = texto.trim().replace(/^BAB-LOTE:/i, '');
    if (!limpio) return;
    setBuscando(true);
    setError('');
    try {
      const lote = await api<{ _id: string }>(`/lotes/codigo/${encodeURIComponent(limpio)}`);
      ir({ pantalla: 'lote', loteId: lote._id });
    } catch (e) {
      setError((e as Error).message);
      leido.current = false;
    } finally {
      setBuscando(false);
    }
  };

  return (
    <View style={[estilos.pantalla, { padding: 18, gap: 14 }]}>
      {!permiso ? null : permiso.granted ? (
        <View style={{ height: 320, borderRadius: 16, overflow: 'hidden', backgroundColor: '#000' }}>
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={({ data }) => {
              if (leido.current || buscando) return;
              if (!/^BAB-LOTE:/i.test(data)) {
                setError('Ese código no es una etiqueta de lote del Banco de Alimentos.');
                return;
              }
              leido.current = true;
              abrir(data);
            }}
          />
        </View>
      ) : (
        <View style={[estilos.tarjeta, { gap: 10 }]}>
          <Text style={estilos.texto}>Para leer las etiquetas, la app necesita usar la cámara.</Text>
          {permiso.canAskAgain ? (
            <Boton texto="Permitir la cámara" onPress={pedirPermiso} />
          ) : (
            <Boton texto="Abrir ajustes del teléfono" onPress={() => Linking.openSettings()} />
          )}
        </View>
      )}
      <Text style={estilos.suave}>Apunta al código QR de la etiqueta. Si está dañada, escribe el código del lote.</Text>
      <Campo etiqueta="Código del lote" value={codigo} onChangeText={setCodigo} autoCapitalize="characters" placeholder="Ej.: L-20261208-001" />
      <Boton texto="Buscar" onPress={() => abrir(codigo)} cargando={buscando} secundario />
      <Error texto={error} />
      {buscando ? <Text style={{ color: colores.suave }}>Buscando el lote…</Text> : null}
    </View>
  );
}

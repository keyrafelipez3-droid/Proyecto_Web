import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Pressable, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { EXTENSIONES, subirArchivo } from '../lib/api';
import { Boton, colores, Error, estilos } from '../ui';

export interface Evidencia {
  uri: string;
  tipo: 'foto' | 'video' | 'documento';
  nombre: string;
  id?: string;
  subiendo: boolean;
  error?: string;
}

const DOCUMENTOS = Object.keys(EXTENSIONES).filter((m) => m.startsWith('application/'));
const MAX_VIDEO_SEG = 60;

export function Evidencias({
  tabla,
  titulo,
  maximo,
  conVideo = true,
  onCambio,
}: {
  tabla: string;
  titulo: string;
  maximo?: number;
  conVideo?: boolean;
  onCambio: (lista: Evidencia[]) => void;
}) {
  const [lista, setLista] = useState<Evidencia[]>([]);

  const avisar = useRef(onCambio);
  avisar.current = onCambio;
  useEffect(() => avisar.current(lista), [lista]);

  const actualizar = (f: (l: Evidencia[]) => Evidencia[]) => setLista(f);

  const subir = async (e: Evidencia, mime: string) => {
    actualizar((l) => [...l, e]);
    try {
      const r = await subirArchivo(e.uri, tabla, mime, e.tipo === 'documento' ? e.nombre : undefined);
      actualizar((l) => l.map((x) => (x.uri === e.uri ? { ...x, id: r._id, subiendo: false } : x)));
    } catch (err) {
      actualizar((l) => l.map((x) => (x.uri === e.uri ? { ...x, subiendo: false, error: (err as Error).message } : x)));
    }
  };

  const camara = async (video: boolean) => {
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert('Permiso de cámara', 'Activa el permiso de cámara para registrar la evidencia.');
      return;
    }
    const r = await ImagePicker.launchCameraAsync(
      video
        ? { mediaTypes: 'videos', videoMaxDuration: MAX_VIDEO_SEG }
        : { mediaTypes: 'images', quality: 0.6 },
    );
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    const mime = video ? 'video/mp4' : a.mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
    await subir({ uri: a.uri, tipo: video ? 'video' : 'foto', nombre: a.fileName ?? '', subiendo: true }, mime);
  };

  const documento = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: DOCUMENTOS, copyToCacheDirectory: true });
    const a = r.assets?.[0];
    if (r.canceled || !a) return;
    if (!a.mimeType || !EXTENSIONES[a.mimeType]) {
      Alert.alert('Formato no permitido', 'Elige un PDF, Word (.docx) o Excel (.xlsx).');
      return;
    }
    await subir({ uri: a.uri, tipo: 'documento', nombre: a.name, subiendo: true }, a.mimeType);
  };

  const lleno = maximo !== undefined && lista.filter((e) => !e.error).length >= maximo;
  const conError = lista.find((e) => e.error);

  return (
    <View style={{ gap: 10 }}>
      <Text style={estilos.subtitulo}>{titulo}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {lista.map((e) => (
          <View key={e.uri} style={{ alignItems: 'center', gap: 2, width: 90 }}>
            {e.tipo === 'foto' ? (
              <Image source={{ uri: e.uri }} style={{ width: 90, height: 90, borderRadius: 8 }} accessibilityLabel="Foto adjunta" />
            ) : (
              <View
                style={{ width: 90, height: 90, borderRadius: 8, backgroundColor: colores.primarioClaro, alignItems: 'center', justifyContent: 'center', padding: 4 }}
              >
                <Text style={{ color: colores.primario, fontWeight: '700' }}>{e.tipo === 'video' ? 'Video' : 'Documento'}</Text>
                <Text numberOfLines={2} style={[estilos.suave, { fontSize: 11, textAlign: 'center' }]}>
                  {e.nombre}
                </Text>
              </View>
            )}
            <Text style={[estilos.suave, e.error ? { color: colores.peligro } : null]}>
              {e.subiendo ? 'Subiendo…' : e.error ? 'Error' : 'Subido ✓'}
            </Text>
            {!e.subiendo ? (
              <Pressable accessibilityRole="button" onPress={() => actualizar((l) => l.filter((x) => x.uri !== e.uri))}>
                <Text style={{ color: colores.peligro }}>Quitar</Text>
              </Pressable>
            ) : null}
          </View>
        ))}
      </View>
      {conError ? <Error texto={conError.error} /> : null}
      {!lleno ? (
        <View style={{ gap: 8 }}>
          <Boton texto="Tomar foto" secundario onPress={() => camara(false)} />
          {conVideo ? <Boton texto={`Grabar video (hasta ${MAX_VIDEO_SEG} s)`} secundario onPress={() => camara(true)} /> : null}
          <Boton texto="Adjuntar PDF, Word o Excel" secundario onPress={documento} />
        </View>
      ) : null}
    </View>
  );
}

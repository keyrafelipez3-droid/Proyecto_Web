import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { api } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { fechaHora } from '../../lib/formato';
import { Boton, colores, Error, estilos, Insignia } from '../../ui';
import { Conversacion, esBanco, temaDe } from './mensajes';

export function ConversacionScreen({
  conversacionId,
  rol,
  usuarioId,
  avisar,
  alLeer,
}: {
  conversacionId: string;
  rol: string;
  usuarioId: string;
  avisar: (t: string, d?: string) => void;
  alLeer: () => void;
}) {
  const conv = usarCarga<Conversacion>(`/conversaciones/${conversacionId}`);
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const c = conv.datos;
  const banco = esBanco(rol);

  // Abrirla la marca como leída en la API: la campana se actualiza
  useEffect(() => {
    if (c) alLeer();
  }, [c, alLeer]);

  // Mientras está abierta, revisa respuestas nuevas cada 20 s
  useEffect(() => {
    const t = setInterval(() => conv.cargar(), 20_000);
    return () => clearInterval(t);
  }, [conv.cargar]);

  const responder = async () => {
    if (!texto.trim()) return;
    setEnviando(true);
    setError('');
    try {
      await api(`/conversaciones/${conversacionId}/mensajes`, { method: 'POST', body: { texto: texto.trim() } });
      setTexto('');
      await conv.cargar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const cerrar = async () => {
    setEnviando(true);
    try {
      await api(`/conversaciones/${conversacionId}/cerrar`, { method: 'PATCH' });
      avisar('Conversación resuelta');
      await conv.cargar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  if (!c) {
    return (
      <View style={[estilos.pantalla, estilos.contenido]}>
        <Error texto={conv.error} />
        {!conv.error ? <Text style={estilos.suave}>Cargando…</Text> : null}
      </View>
    );
  }
  const t = temaDe(c.tema);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView
        ref={scroll}
        style={estilos.pantalla}
        contentContainerStyle={[estilos.contenido, { paddingBottom: 16 }]}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
      >
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Insignia texto={t.nombre} color={t.color} />
          {c.estado === 'cerrada' ? <Insignia texto="Resuelta" color={colores.suave} /> : null}
        </View>
        <Text style={estilos.titulo}>{c.asunto}</Text>
        {banco ? <Text style={estilos.suave}>{c.entidad ? `${c.entidad} · ${c.personaNombre}` : c.personaNombre}</Text> : null}
        {c.mensajes.map((m, i) => {
          const mio = String(m.autorId) === usuarioId;
          return (
            <View
              key={m._id ?? i}
              style={{
                alignSelf: mio ? 'flex-end' : 'flex-start',
                maxWidth: '85%',
                backgroundColor: mio ? colores.primario : '#fff',
                borderWidth: mio ? 0 : 1,
                borderColor: colores.borde,
                borderRadius: 14,
                borderBottomRightRadius: mio ? 4 : 14,
                borderBottomLeftRadius: mio ? 14 : 4,
                padding: 10,
                gap: 2,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: mio ? '#fde2e3' : m.deBanco ? colores.primario : colores.suave }}>
                {mio ? 'Tú' : m.deBanco && !banco ? `Banco · ${m.nombre}` : m.nombre}
              </Text>
              <Text style={{ fontSize: 15, color: mio ? '#fff' : colores.texto }}>{m.texto}</Text>
              <Text style={{ fontSize: 11, color: mio ? '#fde2e3' : colores.suave, textAlign: 'right' }}>{fechaHora(m.fecha)}</Text>
            </View>
          );
        })}
      </ScrollView>
      <View style={{ padding: 12, gap: 8, borderTopWidth: 1, borderTopColor: colores.borde, backgroundColor: '#fff' }}>
        <Error texto={error} />
        {c.estado === 'abierta' ? (
          <>
            <TextInput
              value={texto}
              onChangeText={setTexto}
              placeholder="Escribe tu respuesta"
              placeholderTextColor="#9aa19c"
              multiline
              maxLength={2000}
              accessibilityLabel="Respuesta"
              style={[estilos.input, { maxHeight: 120 }]}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 2 }}>
                <Boton texto="Enviar" onPress={responder} cargando={enviando} deshabilitado={!texto.trim()} />
              </View>
              <View style={{ flex: 1 }}>
                <Boton secundario texto="Resuelta" onPress={cerrar} deshabilitado={enviando} />
              </View>
            </View>
          </>
        ) : (
          <Text style={estilos.suave}>Esta conversación ya se resolvió. Si necesitas algo más, escribe una nueva.</Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

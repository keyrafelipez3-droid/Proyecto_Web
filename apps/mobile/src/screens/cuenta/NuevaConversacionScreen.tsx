import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { api } from '../../lib/api';
import { Boton, Campo, colores, Error, estilos } from '../../ui';
import type { Navegar } from '../../navegacion';
import { Conversacion, TEMAS } from './mensajes';

export function NuevaConversacionScreen({ ir, avisar }: { ir: Navegar; avisar: (t: string, d?: string) => void }) {
  const [tema, setTema] = useState('');
  const [asunto, setAsunto] = useState('');
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [tocado, setTocado] = useState(false);

  const errores = {
    tema: !tema ? 'Elige de qué se trata' : '',
    asunto: asunto.trim().length < 3 ? 'Escribe un asunto de al menos 3 letras' : '',
    texto: texto.trim().length < 2 ? 'Escribe tu mensaje' : '',
  };

  const enviar = async () => {
    setTocado(true);
    setError('');
    if (errores.tema || errores.asunto || errores.texto) return;
    setEnviando(true);
    try {
      const c = await api<Conversacion>('/conversaciones', { method: 'POST', body: { tema, asunto: asunto.trim(), texto: texto.trim() } });
      avisar('Mensaje enviado', 'El Banco te responderá por aquí.');
      ir({ pantalla: 'conversacion', conversacionId: c._id });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
        <Text style={estilos.etiqueta}>¿De qué se trata?</Text>
        {TEMAS.map((t) => {
          const activo = t._id === tema;
          return (
            <Pressable
              key={t._id}
              accessibilityRole="radio"
              accessibilityState={{ checked: activo }}
              onPress={() => setTema(t._id)}
              style={[estilos.tarjeta, { flexDirection: 'row', alignItems: 'center', gap: 12 }, activo && { borderColor: t.color, borderWidth: 2 }]}
            >
              <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: t.color }} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colores.texto, fontSize: 15 }}>{t.nombre}</Text>
                <Text style={estilos.suave}>{t.detalle}</Text>
              </View>
            </Pressable>
          );
        })}
        {tocado && errores.tema ? <Text style={{ color: colores.peligro }}>{errores.tema}</Text> : null}
        <Campo etiqueta="Asunto" value={asunto} onChangeText={setAsunto} maxLength={120} placeholder="Ej.: Llegó arroz con el empaque roto" error={tocado ? errores.asunto : ''} />
        <Campo
          etiqueta="Mensaje"
          value={texto}
          onChangeText={setTexto}
          maxLength={2000}
          multiline
          style={{ minHeight: 120, textAlignVertical: 'top' }}
          placeholder="Cuéntanos con detalle"
          error={tocado ? errores.texto : ''}
        />
        <Error texto={error} />
        <Boton texto="Enviar al Banco" onPress={enviar} cargando={enviando} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

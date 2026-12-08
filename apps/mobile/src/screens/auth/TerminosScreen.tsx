import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, sesion, UsuarioSesion } from '../../lib/api';
import { FECHA_TERMINOS, seccionesPara, VERSION_TERMINOS } from '../../lib/terminos';
import { Boton, Campo, colores, Error, estilos } from '../../ui';
import { PanelFirma } from '../../componentes/PanelFirma';

/** Se muestra al entrar mientras la persona no aceptó la versión vigente de los términos. */
export function TerminosScreen({
  usuario,
  onAceptar,
  salir,
}: {
  usuario: UsuarioSesion;
  onAceptar: (u: UsuarioSesion) => void;
  salir: () => void;
}) {
  const [acepta, setAcepta] = useState(false);
  const [nombreFirma, setNombreFirma] = useState(usuario.rol === 'donante' || usuario.rol === 'organizacion' ? '' : usuario.nombre);
  const [documento, setDocumento] = useState('');
  const [firma, setFirma] = useState<string | null>(null);
  const [firmando, setFirmando] = useState(false);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const aceptar = async () => {
    if (!acepta) {
      setError('Marca la casilla para confirmar que leíste y aceptas los términos');
      return;
    }
    if (nombreFirma.trim().length < 5) {
      setError('Escribe tu nombre completo, tal como firmas');
      return;
    }
    if (!firma) {
      setError('Dibuja tu firma en el recuadro');
      return;
    }
    setCargando(true);
    setError('');
    try {
      await api('/auth/aceptar-terminos', { method: 'PATCH', body: { version: VERSION_TERMINOS, nombreFirma: nombreFirma.trim(), documento: documento.trim() || undefined, firma } });
      const nuevo = { ...usuario, terminosPendientes: false };
      await sesion.actualizarUsuario(nuevo);
      onAceptar(nuevo);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <View style={estilos.pantalla}>
      <ScrollView contentContainerStyle={estilos.contenido} scrollEnabled={!firmando} keyboardShouldPersistTaps="handled">
        <Text style={estilos.titulo} accessibilityRole="header">
          Términos y condiciones
        </Text>
        <Text style={estilos.texto}>
          Hola, {usuario.nombre}. Antes de continuar, lee y acepta los términos vigentes desde el {FECHA_TERMINOS}. Aquí están las reglas
          generales y las de tu rol. El Aviso de privacidad completo está en la página web del Banco.
        </Text>
        {seccionesPara(usuario.rol).map((s) => (
          <View key={s.titulo} style={[estilos.tarjeta, { gap: 8 }]}>
            <Text style={estilos.subtitulo} accessibilityRole="header">
              {s.titulo}
            </Text>
            {s.parrafos.map((p, i) => (
              <Text key={i} style={estilos.texto}>
                {p}
              </Text>
            ))}
          </View>
        ))}
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: acepta }}
          onPress={() => setAcepta((v) => !v)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}
        >
          <Ionicons name={acepta ? 'checkbox' : 'square-outline'} size={28} color={colores.primario} />
          <Text style={[estilos.texto, { flex: 1 }]}>Leí y acepto los Términos y condiciones y el Aviso de privacidad.</Text>
        </Pressable>
        <View style={[estilos.tarjeta, { gap: 12 }]}>
          <Text style={estilos.subtitulo} accessibilityRole="header">
            Tu firma
          </Text>
          <Text style={estilos.texto}>Queda como constancia de que aceptaste esta versión. Solo la ve la administración del Banco.</Text>
          <Campo etiqueta="Nombre completo de quien firma" value={nombreFirma} onChangeText={setNombreFirma} autoComplete="name" maxLength={120} />
          <Campo etiqueta="Carnet de identidad (opcional)" value={documento} onChangeText={setDocumento} placeholder="Ej. 1234567 CB" maxLength={20} />
          <PanelFirma alCambiar={setFirma} alTocar={setFirmando} firmado={Boolean(firma)} />
        </View>
        <Error texto={error} />
        <Boton texto="Firmo y acepto" onPress={aceptar} cargando={cargando} />
        <Boton texto="No acepto, salir" onPress={salir} secundario />
      </ScrollView>
    </View>
  );
}

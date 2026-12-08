import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, sesion, UsuarioSesion } from '../../lib/api';
import { FECHA_TERMINOS, seccionesPara, VERSION_TERMINOS } from '../../lib/terminos';
import { Boton, colores, Error, estilos } from '../../ui';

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
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const aceptar = async () => {
    if (!acepta) {
      setError('Marca la casilla para confirmar que leíste y aceptas los términos');
      return;
    }
    setCargando(true);
    setError('');
    try {
      await api('/auth/aceptar-terminos', { method: 'PATCH', body: { version: VERSION_TERMINOS } });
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
      <ScrollView contentContainerStyle={estilos.contenido}>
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
        <Error texto={error} />
        <Boton texto="Acepto y continúo" onPress={aceptar} cargando={cargando} />
        <Boton texto="No acepto, salir" onPress={salir} secundario />
      </ScrollView>
    </View>
  );
}

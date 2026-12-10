import { useState } from 'react';
import { Image, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, API_URL, sesion, UsuarioSesion, WEB_URL } from '../../lib/api';
import { Boton, Campo, colores, Error, estilos } from '../../ui';
import { Entrada, Pulso } from '../../componentes/Movimiento';

export function LoginScreen({ onEntrar, verViaje }: { onEntrar: (u: UsuarioSesion) => void; verViaje: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [tocado, setTocado] = useState({ email: false, password: false });
  const [pideCodigo, setPideCodigo] = useState(false);
  const [codigo, setCodigo] = useState('');

  const correo = email.trim();
  const errores = {
    email: !correo ? 'Escribe tu correo' : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo) ? 'El correo no es válido, por ejemplo nombre@bab.bo' : '',
    password: !password ? 'Escribe tu contraseña' : password.length < 8 ? 'La contraseña tiene al menos 8 caracteres' : '',
  };

  const entrar = async () => {
    setError('');
    setTocado({ email: true, password: true });
    if (errores.email || errores.password) return;
    if (pideCodigo && !/^\d{6}$/.test(codigo)) {
      setError('Escribe los 6 números de tu aplicación de verificación');
      return;
    }
    setCargando(true);
    try {
      const r = await api<{ access_token?: string; usuario?: UsuarioSesion; requiereCodigo?: boolean }>('/auth/login', {
        method: 'POST',
        body: pideCodigo ? { email: correo, password, codigo } : { email: correo, password },
      });
      if (r.requiereCodigo || !r.access_token || !r.usuario) {
        setPideCodigo(true);
        return;
      }
      await sesion.guardar(r.access_token, r.usuario);
      onEntrar(r.usuario);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colores.primario }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 24 }}>
        <Entrada style={{ gap: 8 }}>
          <Image
            source={require('../../../assets/marca/jucumari.png')}
            style={{ width: 120, height: 120 }}
            accessibilityLabel="Logo del Banco de Alimentos de Bolivia: un jucumari abrazando un corazón"
          />
          <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>Banco de Alimentos de Bolivia</Text>
          <Text style={{ color: '#fde2e3', fontSize: 15 }}>Recepción de donaciones desde el teléfono.</Text>
        </Entrada>
        <Entrada retraso={160} style={[estilos.tarjeta, { padding: 18, gap: 14, borderRadius: 18, borderWidth: 0, elevation: 8, shadowColor: '#2e1f16', shadowOpacity: 0.25, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } }]}>
          <Campo
            etiqueta="Email"
            value={email}
            onChangeText={setEmail}
            onBlur={() => setTocado((t) => ({ ...t, email: true }))}
            error={tocado.email ? errores.email : ''}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="username"
          />
          <Campo
            etiqueta="Contraseña"
            value={password}
            onChangeText={setPassword}
            onBlur={() => setTocado((t) => ({ ...t, password: true }))}
            error={tocado.password ? errores.password : ''}
            secreto
            autoCapitalize="none"
            autoComplete="password"
            textContentType="password"
            onSubmitEditing={entrar}
          />
          {pideCodigo ? (
            <Campo
              etiqueta="Código de verificación (6 dígitos)"
              value={codigo}
              onChangeText={(t) => setCodigo(t.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              autoComplete="one-time-code"
              textContentType="oneTimeCode"
              placeholder="123456"
              autoFocus
            />
          ) : null}
          <Error texto={error} />
          <Boton texto={pideCodigo ? 'Verificar y entrar' : 'Entrar'} onPress={entrar} cargando={cargando} />
          <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`${WEB_URL}/olvide`)} hitSlop={8}>
            <Text style={{ color: colores.primario, fontWeight: '600', textAlign: 'center' }}>¿Olvidaste tu contraseña?</Text>
          </Pressable>
          <Text style={estilos.suave}>API: {API_URL}</Text>
        </Entrada>
        <Entrada retraso={320}>
          <Pulso>
            <Pressable
              accessibilityRole="button"
              onPress={verViaje}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                borderRadius: 14,
                backgroundColor: 'rgba(255,255,255,0.14)',
                opacity: pressed ? 0.75 : 1,
              })}
            >
              <Ionicons name="map-outline" size={24} color="#fff" />
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>El viaje de un alimento</Text>
                <Text style={{ color: '#fde2e3', fontSize: 14 }}>Mira en 3D cómo llega una donación a la mesa</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#fff" />
            </Pressable>
          </Pulso>
        </Entrada>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

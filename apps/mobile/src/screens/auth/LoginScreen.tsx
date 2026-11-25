import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { api, API_URL, sesion, UsuarioSesion } from '../../lib/api';
import { Boton, Campo, colores, Error, estilos } from '../../ui';

export function LoginScreen({ onEntrar }: { onEntrar: (u: UsuarioSesion) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const entrar = async () => {
    setError('');
    setCargando(true);
    try {
      const r = await api<{ access_token: string; usuario: UsuarioSesion }>('/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      await sesion.guardar(r.access_token, r.usuario);
      onEntrar(r.usuario);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colores.verdeOscuro }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 24 }}>
        <View style={{ gap: 8 }}>
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 14,
              backgroundColor: colores.naranja,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800' }}>BA</Text>
          </View>
          <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>Banco de Alimentos de Bolivia</Text>
          <Text style={{ color: '#d8e8de', fontSize: 15 }}>Recepción de donaciones desde el teléfono.</Text>
        </View>
        <View style={[estilos.tarjeta, { padding: 18, gap: 14 }]}>
          <Campo
            etiqueta="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="username"
          />
          <Campo
            etiqueta="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="password"
            textContentType="password"
            onSubmitEditing={entrar}
          />
          <Error texto={error} />
          <Boton texto="Entrar" onPress={entrar} cargando={cargando} />
          <Text style={estilos.suave}>API: {API_URL}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

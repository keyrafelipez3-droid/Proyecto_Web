import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, API_URL, sesion, UsuarioSesion } from '../../lib/api';
import { Boton, Campo, colores, Error, estilos } from '../../ui';

export function LoginScreen({ onEntrar, verViaje }: { onEntrar: (u: UsuarioSesion) => void; verViaje: () => void }) {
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
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colores.primario }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 24 }}>
        <View style={{ gap: 8 }}>
          <Image
            source={require('../../../assets/marca/jucumari.png')}
            style={{ width: 120, height: 120 }}
            accessibilityLabel="Logo del Banco de Alimentos de Bolivia: un jucumari abrazando un corazón"
          />
          <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>Banco de Alimentos de Bolivia</Text>
          <Text style={{ color: '#fde2e3', fontSize: 15 }}>Recepción de donaciones desde el teléfono.</Text>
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
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Share, Switch, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { api, sesion, subirFoto, UsuarioSesion, WEB_URL } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { fecha } from '../../lib/formato';
import { Boton, Campo, colores, Error, estilos } from '../../ui';
import { Avatar } from '../../componentes/Avatar';
import type { Navegar } from '../../navegacion';

const ROL: Record<string, string> = {
  administrador: 'Administración',
  coordinador: 'Coordinación',
  voluntario: 'Voluntariado',
  donante: 'Donante',
  organizacion: 'Organización',
};

/** Misma regla de la API (letras y números, 8 o más) */
const REGLA_CLAVE = /^(?=.*[A-Za-zÁÉÍÓÚáéíóúÑñ])(?=.*\d).{8,72}$/;

interface Certificado {
  codigo: string;
  emitido: string;
  nombre: string;
}
interface VistaCertificado {
  tipo: 'donante' | 'voluntario';
  nombre: string;
  datos: { kg: number; donaciones: number; aportes: number; entregas: number; organizaciones: number; personas: number; registros: number };
  desde?: string | null;
  puedeEmitir: boolean;
  reconocimientoPublico: boolean;
  ultimo?: Certificado | null;
}

function Seccion({ titulo, icono, children }: { titulo: string; icono: keyof typeof Ionicons.glyphMap; children: React.ReactNode }) {
  return (
    <View style={[estilos.tarjeta, { gap: 10, padding: 16 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name={icono} size={20} color={colores.primario} />
        <Text style={{ fontSize: 17, fontWeight: '700', color: colores.texto }}>{titulo}</Text>
      </View>
      {children}
    </View>
  );
}

function FotoPerfil({ usuario, alCambiar }: { usuario: UsuarioSesion; alCambiar: (u: UsuarioSesion) => void }) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');

  const guardar = async (foto: string) => {
    const r = await api<{ foto: string | null }>('/auth/foto', { method: 'PATCH', body: { foto } });
    const nuevo = { ...usuario, foto: r.foto };
    await sesion.actualizarUsuario(nuevo);
    alCambiar(nuevo);
  };

  const elegir = async (camara: boolean) => {
    setError('');
    const permiso = camara ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert('Permiso necesario', camara ? 'Activa el permiso de cámara para tomarte una foto.' : 'Activa el permiso de fotos para elegir una imagen.');
      return;
    }
    // Recorte cuadrado y calidad baja: la foto pesa poco y sube rápido con datos móviles
    const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', allowsEditing: true, aspect: [1, 1], quality: 0.5 };
    const r = camara ? await ImagePicker.launchCameraAsync({ ...opciones, cameraType: ImagePicker.CameraType.front }) : await ImagePicker.launchImageLibraryAsync(opciones);
    const a = r.assets?.[0];
    if (r.canceled || !a) return;
    setSubiendo(true);
    try {
      const archivo = await subirFoto(a.uri, 'usuarios', a.mimeType ?? 'image/jpeg');
      await guardar(archivo.url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubiendo(false);
    }
  };

  const quitar = async () => {
    setSubiendo(true);
    try {
      await guardar('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <Avatar nombre={usuario.nombre} foto={usuario.foto} tam={96} borde={colores.naranja} />
      <Text style={estilos.titulo}>{usuario.nombre}</Text>
      <Text style={estilos.suave}>
        {usuario.email} · {ROL[usuario.rol] ?? usuario.rol}
      </Text>
      <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch' }}>
        <View style={{ flex: 1 }}>
          <Boton secundario texto="Tomar foto" onPress={() => elegir(true)} cargando={subiendo} />
        </View>
        <View style={{ flex: 1 }}>
          <Boton secundario texto="Galería" onPress={() => elegir(false)} deshabilitado={subiendo} />
        </View>
      </View>
      {usuario.foto ? (
        <Pressable accessibilityRole="button" onPress={quitar} disabled={subiendo} hitSlop={8}>
          <Text style={{ color: colores.peligro, fontWeight: '600' }}>Quitar mi foto</Text>
        </Pressable>
      ) : null}
      <Error texto={error} />
    </View>
  );
}

function CambiarClave({ avisar }: { avisar: (t: string, d?: string) => void }) {
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [tocado, setTocado] = useState(false);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const errores = {
    actual: !actual ? 'Escribe tu contraseña actual' : '',
    nueva: !REGLA_CLAVE.test(nueva) ? 'Al menos 8 caracteres, con letras y números' : nueva === actual ? 'Debe ser distinta de la actual' : '',
    repetir: repetir !== nueva ? 'No coincide con la nueva' : '',
  };
  const guardar = async () => {
    setTocado(true);
    setError('');
    if (errores.actual || errores.nueva || errores.repetir) return;
    setGuardando(true);
    try {
      await api('/auth/cambiar-clave', { method: 'PATCH', body: { actual, nueva } });
      setActual('');
      setNueva('');
      setRepetir('');
      setTocado(false);
      avisar('Contraseña cambiada', 'Úsala la próxima vez que entres.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };
  return (
    <>
      <Campo etiqueta="Contraseña actual" value={actual} onChangeText={setActual} secreto autoCapitalize="none" error={tocado ? errores.actual : ''} />
      <Campo etiqueta="Contraseña nueva" value={nueva} onChangeText={setNueva} secreto autoCapitalize="none" autoComplete="new-password" error={tocado ? errores.nueva : ''} />
      <Campo etiqueta="Repite la nueva" value={repetir} onChangeText={setRepetir} secreto autoCapitalize="none" error={tocado ? errores.repetir : ''} />
      <Error texto={error} />
      <Boton texto="Cambiar contraseña" onPress={guardar} cargando={guardando} />
    </>
  );
}

function MiCertificado({ avisar }: { avisar: (t: string, d?: string) => void }) {
  const vista = usarCarga<VistaCertificado>('/certificados/mio');
  const [emitiendo, setEmitiendo] = useState(false);
  const [error, setError] = useState('');
  const v = vista.datos;
  const enlace = (codigo: string) => `${WEB_URL}/reconocimientos?codigo=${encodeURIComponent(codigo)}#verificar`;

  const emitir = async () => {
    setEmitiendo(true);
    setError('');
    try {
      await api<Certificado>('/certificados/mio', { method: 'POST' });
      await vista.cargar();
      avisar('Certificado emitido', 'Ya puedes compartir su código.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEmitiendo(false);
    }
  };

  const publico = async (valor: boolean) => {
    try {
      await api('/certificados/reconocimiento', { method: 'PATCH', body: { publico: valor } });
      await vista.cargar();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (vista.error) return <Error texto={vista.error} />;
  if (!v) return <Text style={estilos.suave}>Cargando…</Text>;
  const d = v.datos;
  const cifras =
    v.tipo === 'donante'
      ? [`${d.donaciones} donaciones recibidas`, `${Math.round(d.kg)} kg de alimentos`, `${d.entregas} entregas con tus alimentos`]
      : [`${d.entregas} entregas realizadas`, `${d.organizaciones} organizaciones atendidas`, `${d.registros} registros en el sistema`];

  return (
    <>
      <Text style={estilos.texto}>Certificado de reconocimiento a nombre de {v.nombre}{v.desde ? `, ayudando desde el ${fecha(v.desde)}` : ''}.</Text>
      {cifras.map((c) => (
        <View key={c} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Ionicons name="checkmark-circle" size={18} color={colores.verde} />
          <Text style={estilos.texto}>{c}</Text>
        </View>
      ))}
      {v.ultimo ? (
        <View style={{ backgroundColor: colores.verdeClaro, borderRadius: 10, padding: 12, gap: 6 }}>
          <Text style={estilos.suave}>Último emitido el {fecha(v.ultimo.emitido)}</Text>
          <Text selectable style={{ fontSize: 18, fontWeight: '800', color: colores.texto, letterSpacing: 1 }}>
            {v.ultimo.codigo}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Boton secundario texto="Ver verificación" onPress={() => Linking.openURL(enlace(v.ultimo!.codigo))} />
            </View>
            <View style={{ flex: 1 }}>
              <Boton
                secundario
                texto="Compartir"
                onPress={() =>
                  Share.share({ message: `Mi certificado de reconocimiento del Banco de Alimentos de Bolivia (código ${v.ultimo!.codigo}): ${enlace(v.ultimo!.codigo)}` })
                }
              />
            </View>
          </View>
          <Text style={estilos.suave}>El PDF con código QR se descarga desde Mi cuenta en la página web.</Text>
        </View>
      ) : null}
      {v.puedeEmitir ? (
        <Boton texto={v.ultimo ? 'Emitir uno actualizado' : 'Emitir mi certificado'} onPress={emitir} cargando={emitiendo} />
      ) : (
        <Text style={estilos.suave}>
          {v.tipo === 'donante' ? 'Se habilita cuando el Banco recibe tu primera donación.' : 'Se habilita con tu primera entrega o registro en el sistema.'}
        </Text>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={[estilos.texto, { flex: 1 }]}>Aparecer en la página pública «Quienes ayudan» (sin montos)</Text>
        <Switch
          value={v.reconocimientoPublico}
          onValueChange={publico}
          trackColor={{ true: colores.verde, false: colores.borde }}
          accessibilityLabel="Aparecer en la página pública de quienes ayudan"
        />
      </View>
      <Error texto={error} />
    </>
  );
}

export function CuentaScreen({
  usuario,
  alCambiar,
  avisar,
  ir,
  salir,
}: {
  usuario: UsuarioSesion;
  alCambiar: (u: UsuarioSesion) => void;
  avisar: (t: string, d?: string) => void;
  ir: Navegar;
  salir: () => void;
}) {
  const conCertificado = ['donante', 'voluntario', 'coordinador'].includes(usuario.rol);
  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <FotoPerfil usuario={usuario} alCambiar={alCambiar} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Boton secundario texto="Avisos" onPress={() => ir({ pantalla: 'avisos' })} />
        </View>
        <View style={{ flex: 1 }}>
          <Boton secundario texto="Mensajes" onPress={() => ir({ pantalla: 'mensajes' })} />
        </View>
      </View>
      {conCertificado ? (
        <Seccion titulo="Mi certificado" icono="ribbon-outline">
          <MiCertificado avisar={avisar} />
        </Seccion>
      ) : null}
      {usuario.rol !== 'administrador' ? (
        <Seccion titulo="Cambiar contraseña" icono="key-outline">
          <CambiarClave avisar={avisar} />
        </Seccion>
      ) : (
        <Text style={estilos.suave}>La administración cambia su contraseña y la verificación en dos pasos desde la página web.</Text>
      )}
      <Seccion titulo="Términos y privacidad" icono="document-text-outline">
        <Text style={estilos.suave}>Tu firma de los términos y condiciones quedó guardada. Puedes leerlos cuando quieras.</Text>
        <Boton secundario texto="Leer términos y condiciones" onPress={() => Linking.openURL(`${WEB_URL}/terminos`)} />
        <Boton secundario texto="Política de privacidad" onPress={() => Linking.openURL(`${WEB_URL}/privacidad`)} />
      </Seccion>
      <Boton texto="Cerrar sesión" secundario onPress={salir} />
    </ScrollView>
  );
}

import { useState } from 'react';
import { Linking, RefreshControl, ScrollView, Share, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { fecha } from '../../lib/formato';
import { Certificado, compartirCertificado, logros, urlVerificacion, verCertificado } from '../../lib/certificadoPdf';
import { Boton, colores, Error, estilos } from '../../ui';

interface Vista {
  tipo: 'donante' | 'voluntario';
  nombre: string;
  datos: Certificado['datos'];
  desde?: string | null;
  puedeEmitir: boolean;
  reconocimientoPublico: boolean;
  ultimo?: Certificado | null;
}

/**
 * Certificado de reconocimiento del donante o del voluntariado: vista previa, PDF (ver, guardar o enviar),
 * código para verificarlo y permiso para aparecer en «Quienes ayudan». Es el mismo certificado de la web.
 */
export function CertificadoScreen({ avisar }: { avisar: (t: string, d?: string) => void }) {
  const vista = usarCarga<Vista>('/certificados/mio');
  const [trabajando, setTrabajando] = useState<'' | 'ver' | 'pdf' | 'publico'>('');
  const [error, setError] = useState('');
  const v = vista.datos;

  /** Emite el certificado (si ya hay uno de hoy, la API devuelve ese mismo) y hace algo con él */
  const conCertificado = async (que: 'ver' | 'pdf') => {
    setTrabajando(que);
    setError('');
    try {
      const c = await api<Certificado>('/certificados/mio', { method: 'POST' });
      if (que === 'ver') await verCertificado(c);
      else await compartirCertificado(c);
      if (!v?.ultimo || v.ultimo.codigo !== c.codigo) vista.cargar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setTrabajando('');
    }
  };

  const publico = async (valor: boolean) => {
    setTrabajando('publico');
    try {
      await api('/certificados/reconocimiento', { method: 'PATCH', body: { publico: valor } });
      avisar(valor ? 'Ya apareces en «Quienes ayudan»' : 'Ya no apareces en la página pública');
      await vista.cargar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setTrabajando('');
    }
  };

  if (!v) {
    return (
      <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} refreshControl={<RefreshControl refreshing={vista.cargando} onRefresh={vista.cargar} />}>
        {vista.error ? (
          <>
            <Error texto={vista.error} />
            <Text style={estilos.suave}>
              Si dice que tu cuenta no está vinculada a un donante, escribe al Banco desde Mensajes para que la vincule. Desliza hacia abajo para volver a intentar.
            </Text>
          </>
        ) : (
          <Text style={estilos.suave}>Cargando tu certificado…</Text>
        )}
      </ScrollView>
    );
  }

  const lista = logros(v);
  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} refreshControl={<RefreshControl refreshing={vista.cargando} onRefresh={vista.cargar} />}>
      {/* Vista previa con los colores del certificado */}
      <View style={{ backgroundColor: '#fdf6ec', borderWidth: 3, borderColor: colores.primario, borderRadius: 6, padding: 4 }}>
        <View style={{ borderWidth: 1, borderColor: colores.naranja, padding: 16, alignItems: 'center', gap: 6 }}>
          <Ionicons name="ribbon" size={36} color={colores.naranja} />
          <Text style={{ fontSize: 11, fontWeight: '700', letterSpacing: 2, color: '#6e6056' }}>BANCO DE ALIMENTOS DE BOLIVIA</Text>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#2e1f16', textAlign: 'center', fontFamily: 'serif' }}>Certificado de reconocimiento</Text>
          <Text style={{ fontSize: 13, color: '#6e6056' }}>Se otorga a</Text>
          <Text style={{ fontSize: 22, fontWeight: '800', fontStyle: 'italic', color: colores.primario, textAlign: 'center', fontFamily: 'serif' }}>{v.nombre}</Text>
          {v.desde ? <Text style={estilos.suave}>Ayudando desde el {fecha(v.desde)}</Text> : null}
          {lista.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 6 }}>
              {lista.map((l) => (
                <View key={l.texto} style={{ backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: '#e8dccc', padding: 8, minWidth: 120, alignItems: 'center' }}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: colores.primario }}>{l.cifra}</Text>
                  <Text style={{ fontSize: 12, color: '#6e6056', textAlign: 'center' }}>{l.texto}</Text>
                </View>
              ))}
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', height: 4, alignSelf: 'stretch', marginTop: 8 }}>
            <View style={{ flex: 1, backgroundColor: '#d52b1e' }} />
            <View style={{ flex: 1, backgroundColor: '#f9e400' }} />
            <View style={{ flex: 1, backgroundColor: '#007a33' }} />
          </View>
        </View>
      </View>

      {v.puedeEmitir ? (
        <>
          <Text style={estilos.suave}>El PDF lleva lo que aportaste hasta hoy, un código y un QR para que cualquiera pueda comprobarlo.</Text>
          <Boton texto="Descargar o enviar el PDF" onPress={() => conCertificado('pdf')} cargando={trabajando === 'pdf'} deshabilitado={Boolean(trabajando)} />
          <Boton secundario texto="Ver el certificado completo" onPress={() => conCertificado('ver')} cargando={trabajando === 'ver'} deshabilitado={Boolean(trabajando)} />
        </>
      ) : (
        <Text style={[estilos.texto, { textAlign: 'center' }]}>
          {v.tipo === 'donante' ? 'Tu certificado se habilita cuando el Banco recibe tu primera donación.' : 'Tu certificado se habilita con tu primera entrega o registro en el sistema.'}
        </Text>
      )}
      <Error texto={error} />

      {v.ultimo ? (
        <View style={[estilos.tarjeta, { gap: 6 }]}>
          <Text style={estilos.suave}>Código del último certificado (emitido el {fecha(v.ultimo.emitido)})</Text>
          <Text selectable style={{ fontSize: 18, fontWeight: '800', color: colores.texto, letterSpacing: 1 }}>
            {v.ultimo.codigo}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Boton secundario texto="Verificar" onPress={() => Linking.openURL(`${urlVerificacion(v.ultimo!.codigo)}#verificar`)} />
            </View>
            <View style={{ flex: 1 }}>
              <Boton
                secundario
                texto="Enviar enlace"
                onPress={() => Share.share({ message: `Mi certificado de reconocimiento del Banco de Alimentos de Bolivia (código ${v.ultimo!.codigo}): ${urlVerificacion(v.ultimo!.codigo)}` })}
              />
            </View>
          </View>
        </View>
      ) : null}

      <View style={[estilos.tarjeta, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
        <Text style={[estilos.texto, { flex: 1 }]}>Aparecer en la página pública «Quienes ayudan», con mi nombre y lo que aporté (sin contacto ni montos).</Text>
        <Switch
          value={v.reconocimientoPublico}
          onValueChange={publico}
          disabled={Boolean(trabajando)}
          trackColor={{ true: colores.verde, false: colores.borde }}
          accessibilityLabel="Aparecer en la página pública de quienes ayudan"
        />
      </View>
    </ScrollView>
  );
}

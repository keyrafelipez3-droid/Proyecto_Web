import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Image, Pressable, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { alFaltarTerminos, sesion, UsuarioSesion } from './src/lib/api';
import { colores, estilos } from './src/ui';
import { Ruta, TITULOS } from './src/navegacion';
import { LoginScreen } from './src/screens/auth/LoginScreen';
import { TerminosScreen } from './src/screens/auth/TerminosScreen';
import { InicioScreen } from './src/screens/inicio/InicioScreen';
import { RecepcionScreen } from './src/screens/donaciones/RecepcionScreen';
import { NuevaDonacionScreen } from './src/screens/donaciones/NuevaDonacionScreen';
import { RecibirScreen } from './src/screens/donaciones/RecibirScreen';
import { StockScreen } from './src/screens/inventario/StockScreen';
import { LotesScreen } from './src/screens/inventario/LotesScreen';
import { LoteDetalleScreen } from './src/screens/inventario/LoteDetalleScreen';
import { MovimientoScreen } from './src/screens/inventario/MovimientoScreen';
import { SolicitudesScreen } from './src/screens/solicitudes/SolicitudesScreen';
import { SolicitudDetalleScreen } from './src/screens/solicitudes/SolicitudDetalleScreen';
import { EntregarScreen } from './src/screens/solicitudes/EntregarScreen';
import { EntregasScreen } from './src/screens/solicitudes/EntregasScreen';
import { NuevaSolicitudScreen } from './src/screens/solicitudes/NuevaSolicitudScreen';
import { InicioDonante, InicioOrganizacion } from './src/screens/portal/PortalScreens';
import { Ionicons } from '@expo/vector-icons';
import { Aviso, MensajeAviso } from './src/componentes/Aviso';
import { BarraInferior } from './src/componentes/BarraInferior';
import { ViajeScreen } from './src/viaje/ViajeScreen';
import { DonarScreen } from './src/screens/portal/DonarScreen';
import { Pendientes } from './src/componentes/Pendientes';
import { EscanearScreen } from './src/screens/inventario/EscanearScreen';
import { TemperaturasScreen } from './src/screens/inventario/TemperaturasScreen';
import { ReporteMensualScreen } from './src/screens/portal/ReporteMensualScreen';

function Aplicacion() {
  const insets = useSafeAreaInsets();
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [pila, setPila] = useState<Ruta[]>([{ pantalla: 'inicio' }]);
  const actual = pila[pila.length - 1];
  const [aviso, setAviso] = useState<MensajeAviso | null>(null);
  const [viajePublico, setViajePublico] = useState(false);
  const avisar = useCallback((titulo: string, detalle?: string) => setAviso({ id: Date.now(), titulo, detalle }), []);
  const cerrarAviso = useCallback(() => setAviso(null), []);

  useEffect(() => {
    sesion.cargar().then((u) => {
      setUsuario(u);
      setCargando(false);
    });
  }, []);

  const ir = (r: Ruta) =>
    setPila((p) => {
      const i = p.findIndex((x) => x.pantalla === r.pantalla);
      return i >= 0 ? [...p.slice(0, i), r] : [...p, r];
    });
  const atras = () => setPila((p) => (p.length > 1 ? p.slice(0, -1) : p));

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (viajePublico) {
        setViajePublico(false);
        return true;
      }
      if (pila.length > 1) {
        atras();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [pila.length, viajePublico]);

  const salir = async () => {
    await sesion.cerrar();
    setUsuario(null);
    setPila([{ pantalla: 'inicio' }]);
  };

  useEffect(() => {
    // Una sesión guardada antes de los términos vigentes: la API responde 403 y se muestra la pantalla para aceptarlos.
    alFaltarTerminos(() => setUsuario((u) => (u ? { ...u, terminosPendientes: true } : u)));
    return () => alFaltarTerminos(null);
  }, []);

  if (cargando) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colores.primario} />
      </View>
    );
  }

  if (!usuario && viajePublico) {
    return (
      <View style={{ flex: 1, backgroundColor: colores.fondo }}>
        <StatusBar style="light" />
        <View style={[estilos.cabecera, { paddingTop: insets.top + 10 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={() => setViajePublico(false)} hitSlop={12}>
            <Ionicons name="chevron-back" size={26} color="#fff" />
          </Pressable>
          <Text style={estilos.cabeceraTexto} numberOfLines={1}>
            {TITULOS.viaje}
          </Text>
        </View>
        <View style={{ flex: 1, paddingBottom: insets.bottom }}>
          <ViajeScreen />
        </View>
      </View>
    );
  }

  if (!usuario) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: colores.primario }}>
        <StatusBar style="light" />
        <LoginScreen onEntrar={setUsuario} verViaje={() => setViajePublico(true)} />
      </View>
    );
  }

  if (usuario.terminosPendientes) {
    return (
      <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: colores.fondo }}>
        <StatusBar style="dark" />
        <TerminosScreen usuario={usuario} onAceptar={setUsuario} salir={salir} />
      </View>
    );
  }

  let pantalla: React.ReactNode;
  switch (actual.pantalla) {
    case 'inicio':
      pantalla =
        usuario.rol === 'donante' ? (
          <InicioDonante usuario={usuario} salir={salir} ir={ir} />
        ) : usuario.rol === 'organizacion' ? (
          <InicioOrganizacion salir={salir} ir={ir} />
        ) : (
          <InicioScreen usuario={usuario} ir={ir} salir={salir} />
        );
      break;
    case 'recepcion':
      pantalla = <RecepcionScreen ir={ir} />;
      break;
    case 'nuevaDonacion':
      pantalla = <NuevaDonacionScreen ir={ir} />;
      break;
    case 'recibir':
      pantalla = <RecibirScreen donacionId={actual.donacionId} donante={actual.donante} ir={ir} avisar={avisar} />;
      break;
    case 'stock':
      pantalla = <StockScreen />;
      break;
    case 'lotes':
      pantalla = <LotesScreen ir={ir} />;
      break;
    case 'lote':
      pantalla = <LoteDetalleScreen key={actual.loteId} loteId={actual.loteId} rol={usuario.rol} ir={ir} />;
      break;
    case 'movimiento':
      pantalla = <MovimientoScreen loteId={actual.loteId} codigo={actual.codigo} ir={ir} avisar={avisar} />;
      break;
    case 'solicitudes':
      pantalla = <SolicitudesScreen ir={ir} />;
      break;
    case 'solicitud':
      pantalla = <SolicitudDetalleScreen key={actual.solicitudId} solicitudId={actual.solicitudId} rol={usuario.rol} ir={ir} avisar={avisar} />;
      break;
    case 'entregar':
      pantalla = <EntregarScreen solicitudId={actual.solicitudId} ir={ir} avisar={avisar} />;
      break;
    case 'entregas':
      pantalla = <EntregasScreen />;
      break;
    case 'nuevaSolicitud':
      pantalla = <NuevaSolicitudScreen ir={ir} avisar={avisar} />;
      break;
    case 'viaje':
      pantalla = <ViajeScreen />;
      break;
    case 'donar':
      pantalla = <DonarScreen ir={ir} avisar={avisar} />;
      break;
    case 'escanear':
      pantalla = <EscanearScreen ir={ir} />;
      break;
    case 'temperaturas':
      pantalla = <TemperaturasScreen avisar={avisar} />;
      break;
    case 'reporteMensual':
      pantalla = <ReporteMensualScreen avisar={avisar} />;
      break;
  }

  return (
    <View style={{ flex: 1, backgroundColor: colores.fondo }}>
      <StatusBar style="light" />
      <View style={[estilos.cabecera, { paddingTop: insets.top + 10 }]}>
        {pila.length > 1 ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Volver" onPress={atras} hitSlop={12}>
            <Ionicons name="chevron-back" size={26} color="#fff" />
          </Pressable>
        ) : (
          <Image source={require('./assets/marca/jucumari-icono.png')} style={{ width: 36, height: 36 }} accessibilityIgnoresInvertColors />
        )}
        <Text style={estilos.cabeceraTexto} numberOfLines={1}>
          {TITULOS[actual.pantalla]}
        </Text>
      </View>
      <Pendientes avisar={avisar} />
      <View style={{ flex: 1 }}>{pantalla}</View>
      {usuario.rol === 'donante' || usuario.rol === 'organizacion' ? (
        <View style={{ height: insets.bottom }} />
      ) : (
        <BarraInferior actual={actual.pantalla} ir={(r) => setPila(r.pantalla === 'inicio' ? [r] : [{ pantalla: 'inicio' }, r])} abajo={insets.bottom} />
      )}
      <Aviso mensaje={aviso} alTerminar={cerrarAviso} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Aplicacion />
    </SafeAreaProvider>
  );
}

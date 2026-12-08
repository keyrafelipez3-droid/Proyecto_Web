import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UsuarioSesion } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { Barra, Boton, colores, Error, estilos } from '../../ui';
import type { Navegar, Ruta } from '../../navegacion';
import { Contador, Entrada } from '../../componentes/Movimiento';

interface Resumen {
  donaciones: number;
  kgRecibidos: number;
  lotesActivos: number;
  personasBeneficiadas: number;
  solicitudesPendientes: number;
  entregas: number;
}

interface Alerta {
  nivel: 'peligro' | 'atencion' | 'info';
  texto: string;
  enlace?: string;
}

interface Campana {
  _id: string;
  nombre: string;
  lugar: string;
  metaKg: number;
  kgRecibidos: number;
  diasRestantes: number;
}

const NIVEL: Record<Alerta['nivel'], { color: string; fondo: string; icono: keyof typeof Ionicons.glyphMap }> = {
  peligro: { color: colores.peligro, fondo: colores.peligroClaro, icono: 'alert-circle' },
  atencion: { color: '#9a5b00', fondo: '#fff4e0', icono: 'warning' },
  info: { color: '#2563a8', fondo: '#e8f0fb', icono: 'information-circle' },
};

const ROL: Record<string, string> = {
  administrador: 'Administrador',
  coordinador: 'Coordinador',
  voluntario: 'Voluntario',
};

type Opcion = { titulo: string; detalle: string; icono: keyof typeof Ionicons.glyphMap; destino: Ruta };

const OPCIONES: Opcion[] = [
  { titulo: 'Recibir donación', detalle: 'Pesar, tomar fotos y crear lotes', icono: 'download-outline', destino: { pantalla: 'recepcion' } },
  { titulo: 'Nueva donación', detalle: 'Registrar una que llega sin aviso', icono: 'add-circle-outline', destino: { pantalla: 'nuevaDonacion' } },
  { titulo: 'Escanear etiqueta', detalle: 'Leer el QR de una caja y ver su lote', icono: 'qr-code-outline', destino: { pantalla: 'escanear' } },
  { titulo: 'Temperaturas', detalle: 'Anotar el frío de cámaras y congeladores', icono: 'thermometer-outline', destino: { pantalla: 'temperaturas' } },
  { titulo: 'Lotes', detalle: 'Historia, vencimientos y movimientos', icono: 'layers-outline', destino: { pantalla: 'lotes' } },
  { titulo: 'Solicitudes', detalle: 'Aprobar, rechazar y entregar pedidos', icono: 'clipboard-outline', destino: { pantalla: 'solicitudes' } },
  { titulo: 'Entregas', detalle: 'Comprobantes y personas atendidas', icono: 'gift-outline', destino: { pantalla: 'entregas' } },
  { titulo: 'Stock', detalle: 'Cuánto hay de cada producto', icono: 'cube-outline', destino: { pantalla: 'stock' } },
  { titulo: 'El viaje de un alimento', detalle: 'Recorrido en 3D, de la donación a la mesa', icono: 'map-outline', destino: { pantalla: 'viaje' } },
];

function destinoDe(enlace?: string): Ruta {
  if (enlace?.startsWith('/solicitudes')) return { pantalla: 'solicitudes' };
  if (enlace?.startsWith('/lotes')) return { pantalla: 'lotes' };
  if (enlace?.startsWith('/temperaturas')) return { pantalla: 'temperaturas' };
  return { pantalla: 'inicio' };
}

export function InicioScreen({ usuario, ir, salir }: { usuario: UsuarioSesion; ir: Navegar; salir: () => void }) {
  const resumen = usarCarga<Resumen>('/informes/resumen');
  const alertas = usarCarga<{ alertas: Alerta[]; campanas: Campana[] }>('/informes/alertas');
  const r = resumen.datos;

  const recargar = () => {
    resumen.cargar();
    alertas.cargar();
  };

  const cifras = r
    ? [
        { v: Number(r.kgRecibidos) || 0, t: 'kg recibidos', i: 'scale-outline' as const },
        { v: Number(r.personasBeneficiadas) || 0, t: 'personas alcanzadas en entregas', i: 'people-outline' as const },
        { v: Number(r.solicitudesPendientes) || 0, t: 'pedidos por atender', i: 'clipboard-outline' as const },
        { v: Number(r.lotesActivos) || 0, t: 'lotes con stock', i: 'layers-outline' as const },
      ]
    : [];

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      refreshControl={<RefreshControl refreshing={resumen.cargando} onRefresh={recargar} />}
    >
      <View>
        <Text style={estilos.titulo}>Hola, {usuario.nombre.split(' ')[0]}</Text>
        <Text style={estilos.suave}>{ROL[usuario.rol] ?? usuario.rol} · desliza hacia abajo para actualizar</Text>
      </View>
      <Error texto={resumen.error} />

      {cifras.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {cifras.map((c, k) => (
            <Entrada key={c.t} retraso={k * 80} style={[estilos.tarjeta, { width: '48%', flexGrow: 1 }]}>
              <Ionicons name={c.i} size={20} color={colores.primario} />
              <Contador valor={c.v} style={{ fontSize: 24, fontWeight: '800', color: colores.texto }} />
              <Text style={estilos.suave}>{c.t}</Text>
            </Entrada>
          ))}
        </View>
      ) : null}

      {alertas.datos?.alertas.map((a) => (
        <Pressable
          key={a.texto}
          accessibilityRole="button"
          onPress={() => ir(destinoDe(a.enlace))}
          style={({ pressed }) => [
            { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, backgroundColor: NIVEL[a.nivel].fondo },
            pressed && { opacity: 0.8 },
          ]}
        >
          <Ionicons name={NIVEL[a.nivel].icono} size={22} color={NIVEL[a.nivel].color} />
          <Text style={{ flex: 1, color: NIVEL[a.nivel].color, fontWeight: '600' }}>{a.texto}</Text>
          <Ionicons name="chevron-forward" size={18} color={NIVEL[a.nivel].color} />
        </Pressable>
      ))}

      {alertas.datos?.campanas.map((c) => (
        <View key={c._id} style={estilos.tarjeta}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name="megaphone-outline" size={20} color={colores.naranja} />
            <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: colores.texto }}>{c.nombre}</Text>
            <Text style={{ fontWeight: '800', color: colores.primario }}>{Math.round((c.kgRecibidos / c.metaKg) * 100)}%</Text>
          </View>
          <Text style={estilos.suave}>
            {c.lugar} · faltan {c.diasRestantes} días
          </Text>
          <View style={{ marginVertical: 6 }}>
            <Barra valor={c.kgRecibidos / c.metaKg} color={colores.primario} />
          </View>
          <Text style={estilos.suave}>
            {c.kgRecibidos} de {c.metaKg} kg
          </Text>
        </View>
      ))}

      <Text style={estilos.subtitulo}>¿Qué quieres hacer?</Text>
      {[
        ...OPCIONES,
        ...(usuario.rol === 'administrador'
          ? []
          : [{ titulo: 'Mi certificado', detalle: 'Reconocimiento en PDF por tu voluntariado', icono: 'ribbon-outline', destino: { pantalla: 'certificado' } } as Opcion]),
      ].map((o) =>
        // El voluntariado no aprueba ni rechaza: solo entrega lo que la coordinación aprobó.
        usuario.rol === 'voluntario' && o.titulo === 'Solicitudes' ? { ...o, detalle: 'Ver pedidos aprobados y entregarlos' } : o,
      ).map((o) => (
        <Pressable
          key={o.titulo}
          accessibilityRole="button"
          onPress={() => ir(o.destino)}
          style={({ pressed }) => [estilos.tarjeta, { padding: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }, pressed && { opacity: 0.8 }]}
        >
          <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colores.primarioClaro, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={o.icono} size={24} color={colores.primario} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colores.texto }}>{o.titulo}</Text>
            <Text style={estilos.suave}>{o.detalle}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colores.suave} />
        </Pressable>
      ))}
      <Boton texto="Cerrar sesión" secundario onPress={salir} />
    </ScrollView>
  );
}

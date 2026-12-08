import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { api, UsuarioSesion } from '../../lib/api';
import { Boton, colores, Error, estilos } from '../../ui';
import type { Navegar } from '../../navegacion';

const fecha = (v?: string) => (v ? new Date(v).toLocaleDateString('es-BO', { timeZone: 'UTC' }) : '—');

function Tarjeta({ valor, titulo }: { valor: string | number; titulo: string }) {
  return (
    <View style={[estilos.tarjeta, { flex: 1, minWidth: 140 }]}>
      <Text style={{ fontSize: 22, fontWeight: '800', color: colores.primario }}>{valor}</Text>
      <Text style={estilos.suave}>{titulo}</Text>
    </View>
  );
}

function usarCarga<T>(ruta: string) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setDatos(await api<T>(ruta));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }, [ruta]);
  useEffect(() => {
    cargar();
  }, [cargar]);
  return { datos, error, cargando, cargar };
}

export function InicioDonante({ usuario, salir, ir }: { usuario: UsuarioSesion; salir: () => void; ir: Navegar }) {
  const resumen = usarCarga<any>('/mi/donante/resumen');
  const donaciones = usarCarga<any[]>('/mi/donante/donaciones');
  const r = resumen.datos;
  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      refreshControl={<RefreshControl refreshing={resumen.cargando} onRefresh={() => (resumen.cargar(), donaciones.cargar())} />}
    >
      <Text style={estilos.titulo}>Gracias, {r?.donante?.nombre ?? usuario.nombre}</Text>
      <Text style={estilos.suave}>Esto es lo que donaste y a dónde llegó.</Text>
      <Error texto={resumen.error} />
      <Boton texto="Donar" onPress={() => ir({ pantalla: 'donar' })} />
      <Boton secundario texto="Mi certificado de reconocimiento (PDF)" onPress={() => ir({ pantalla: 'certificado' })} />
      {r ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Tarjeta valor={r.impacto.entregas} titulo="entregas con tus alimentos" />
          <Tarjeta valor={`${r.kgDonados} kg`} titulo="donados" />
          <Tarjeta valor={r.recibidas} titulo="donaciones recibidas" />
          <Tarjeta valor={`Bs ${r.aportesBs}`} titulo="aportes" />
        </View>
      ) : null}
      <Text style={estilos.subtitulo}>Mis donaciones</Text>
      {donaciones.datos?.length === 0 ? <Text style={estilos.suave}>Todavía no hay donaciones a tu nombre.</Text> : null}
      {donaciones.datos?.map((d) => (
        <View key={d._id} style={estilos.tarjeta}>
          <Text style={{ fontWeight: '700', color: colores.texto }}>
            {fecha(d.fecha)} · {d.estado}
          </Text>
          <Text style={estilos.suave}>
            {d.lotes?.length
              ? `${d.pesoKg} kg · ${d.lotes.map((l: any) => `${l.producto} ${l.cantidad} ${l.unidad}`).join(', ')}`
              : d.observaciones
                ? `Anunciaste: ${d.observaciones}`
                : 'Todavía sin recibir'}
          </Text>
        </View>
      ))}
      <Boton texto="Cerrar sesión" secundario onPress={salir} />
    </ScrollView>
  );
}

const ESTADOS: Record<string, string> = {
  pendiente: 'Pendiente de revisión',
  aprobada: 'Aprobada',
  parcial: 'Entregada en parte',
  entregada: 'Entregada',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
};

export function InicioOrganizacion({ salir, ir }: { salir: () => void; ir: Navegar }) {
  const resumen = usarCarga<any>('/mi/organizacion/resumen');
  const solicitudes = usarCarga<{ data: any[] }>('/solicitudes?limit=20');
  const r = resumen.datos;
  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      refreshControl={<RefreshControl refreshing={resumen.cargando} onRefresh={() => (resumen.cargar(), solicitudes.cargar())} />}
    >
      <Text style={estilos.titulo}>{r?.organizacion?.nombre ?? 'Mi organización'}</Text>
      <Error texto={resumen.error} />
      {r ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Tarjeta valor={r.entregas} titulo="entregas recibidas" />
          <Tarjeta valor={r.personasBeneficiadas} titulo="personas alcanzadas (suma de entregas)" />
        </View>
      ) : null}
      <Text style={estilos.subtitulo}>Mis solicitudes</Text>
      <Boton texto="+ Pedir alimentos" onPress={() => ir({ pantalla: 'nuevaSolicitud' })} />
      <Boton secundario texto="Informe del mes (personas atendidas)" onPress={() => ir({ pantalla: 'reporteMensual' })} />
      {solicitudes.datos?.data.length === 0 ? <Text style={estilos.suave}>Todavía no hiciste solicitudes.</Text> : null}
      {solicitudes.datos?.data.map((s) => (
        <View key={s._id} style={estilos.tarjeta}>
          <Text style={{ fontWeight: '700', color: colores.texto }}>
            {fecha(s.createdAt)} · {ESTADOS[s.estado] ?? s.estado}
          </Text>
          {s.productos.map((p: any) => (
            <Text key={p.productoId?._id} style={estilos.suave}>
              {p.productoId?.nombre}: {p.entregado} de {p.cantidad} {p.productoId?.unidad}
            </Text>
          ))}
          {s.motivoRechazo ? <Text style={{ color: colores.peligro }}>{s.motivoRechazo}</Text> : null}
        </View>
      ))}
      <Boton texto="Cerrar sesión" secundario onPress={salir} />
    </ScrollView>
  );
}

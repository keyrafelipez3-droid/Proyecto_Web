import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api, Pagina } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { beneficiario, ESTADO_SOLICITUD, fecha, fechaHora, PRIORIDAD, puedeEntregar, puedeRevisar } from '../../lib/formato';
import { Barra, Boton, Campo, colores, Error, estilos, Insignia } from '../../ui';
import type { Navegar } from '../../navegacion';
import { avance, Solicitud } from './SolicitudesScreen';
import type { Entrega } from './EntregasScreen';

export function SolicitudDetalleScreen({
  solicitudId,
  rol,
  ir,
  avisar,
}: {
  solicitudId: string;
  rol: string;
  ir: Navegar;
  avisar: (titulo: string, detalle?: string) => void;
}) {
  const solicitud = usarCarga<Solicitud>(`/solicitudes/${solicitudId}`);
  const entregas = usarCarga<Pagina<Entrega>>(`/entregas?solicitudId=${solicitudId}&limit=100`);
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const s = solicitud.datos;
  const propias = (entregas.datos?.data ?? []).filter((e) => e.solicitudId?._id === solicitudId);

  const revisar = async (accion: 'aprobar' | 'rechazar') => {
    if (accion === 'rechazar' && motivo.trim().length < 5) {
      setError('Explica el motivo del rechazo (al menos 5 caracteres).');
      return;
    }
    setGuardando(true);
    setError('');
    try {
      await api(`/solicitudes/${solicitudId}/${accion}`, { method: 'PATCH', body: accion === 'rechazar' ? { motivo: motivo.trim() } : {} });
      avisar(accion === 'aprobar' ? 'Solicitud aprobada' : 'Solicitud rechazada', beneficiario(s ?? undefined));
      setRechazando(false);
      solicitud.cargar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  if (!s) {
    return (
      <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido}>
        <Error texto={solicitud.error} />
      </ScrollView>
    );
  }

  const e = ESTADO_SOLICITUD[s.estado] ?? { texto: s.estado, color: colores.suave };
  const p = PRIORIDAD[s.prioridad] ?? { texto: s.prioridad, color: colores.suave };

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={solicitud.cargando} onRefresh={() => (solicitud.cargar(), entregas.cargar())} />}
    >
      <View style={[estilos.tarjeta, { gap: 8 }]}>
        <Text style={estilos.titulo}>{beneficiario(s)}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Insignia texto={e.texto} color={e.color} />
          <Insignia texto={p.texto} color={p.color} />
        </View>
        <Text style={estilos.suave}>
          Pedida el {fechaHora(s.createdAt)}
          {s.solicitadoPor ? ` por ${s.solicitadoPor.nombre}` : ''}
        </Text>
        {s.fechaRequerida ? <Text style={estilos.suave}>Se necesita para el {fecha(s.fechaRequerida)}</Text> : null}
        {s.organizacionId?.personasAtendidas ? <Text style={estilos.suave}>Atiende a {s.organizacionId.personasAtendidas} personas</Text> : null}
        {s.emergenciaId?.afectados ? <Text style={estilos.suave}>{s.emergenciaId.afectados} personas afectadas</Text> : null}
        {s.observaciones ? <Text style={estilos.texto}>{s.observaciones}</Text> : null}
        {s.motivoRechazo ? <Text style={{ color: colores.peligro, fontWeight: '600' }}>Motivo del rechazo: {s.motivoRechazo}</Text> : null}
      </View>

      <Text style={estilos.subtitulo}>Productos ({Math.round(avance(s) * 100)}% entregado)</Text>
      {s.productos.map((x) => (
        <View key={x.productoId?._id} style={[estilos.tarjeta, { gap: 6 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '700', color: colores.texto }}>{x.productoId?.nombre}</Text>
            <Text style={estilos.suave}>
              {x.entregado} de {x.cantidad} {x.productoId?.unidad}
            </Text>
          </View>
          <Barra valor={x.cantidad ? x.entregado / x.cantidad : 0} />
        </View>
      ))}

      <Error texto={error} />

      {s.estado === 'pendiente' && puedeRevisar(rol) ? (
        rechazando ? (
          <>
            <Campo etiqueta="Motivo del rechazo" value={motivo} onChangeText={setMotivo} placeholder="Ej.: no hay stock de leche esta semana" multiline />
            <Boton texto="Confirmar rechazo" onPress={() => revisar('rechazar')} cargando={guardando} />
            <Boton texto="Cancelar" secundario onPress={() => setRechazando(false)} />
          </>
        ) : (
          <>
            <Boton texto="Aprobar solicitud" onPress={() => revisar('aprobar')} cargando={guardando} />
            <Boton texto="Rechazar" secundario onPress={() => setRechazando(true)} />
          </>
        )
      ) : null}

      {s.estado === 'pendiente' && !puedeRevisar(rol) ? <Text style={estilos.suave}>Un coordinador debe aprobarla antes de entregar.</Text> : null}

      {(s.estado === 'aprobada' || s.estado === 'parcial') && puedeEntregar(rol) ? (
        <Boton texto={s.estado === 'parcial' ? 'Entregar lo que falta' : 'Entregar alimentos'} onPress={() => ir({ pantalla: 'entregar', solicitudId })} />
      ) : null}

      {propias.length ? <Text style={estilos.subtitulo}>Entregas</Text> : null}
      {propias.map((en) => (
        <Pressable
          key={en._id}
          accessibilityRole="button"
          onPress={() => ir({ pantalla: 'entregas' })}
          style={[estilos.tarjeta, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}
        >
          <Ionicons name="receipt-outline" size={22} color={colores.verde} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: colores.texto }}>{en.codigo}</Text>
            <Text style={estilos.suave}>
              {fechaHora(en.fecha)} · recibió {en.recibidoPor?.nombre}
            </Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

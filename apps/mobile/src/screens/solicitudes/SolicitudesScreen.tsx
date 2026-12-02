import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Pagina } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { beneficiario, ESTADO_SOLICITUD, fecha, PRIORIDAD } from '../../lib/formato';
import { Barra, Boton, Chips, colores, Error, estilos, Insignia, Vacio } from '../../ui';
import type { Navegar } from '../../navegacion';

export interface ProductoPedido {
  productoId?: { _id: string; nombre: string; unidad: string };
  cantidad: number;
  entregado: number;
}

export interface Solicitud {
  _id: string;
  estado: string;
  prioridad: string;
  fechaRequerida?: string;
  createdAt: string;
  observaciones?: string;
  motivoRechazo?: string;
  organizacionId?: { _id: string; nombre: string; zona?: string; personasAtendidas?: number } | null;
  emergenciaId?: { _id: string; tipo: string; zona: string; afectados?: number } | null;
  solicitadoPor?: { nombre: string };
  productos: ProductoPedido[];
}

const FILTROS = [
  { _id: 'atender', nombre: 'Por atender' },
  { _id: 'pendiente', nombre: 'Por aprobar' },
  { _id: 'cerradas', nombre: 'Cerradas' },
  { _id: 'todas', nombre: 'Todas' },
];

const ORDEN_PRIORIDAD: Record<string, number> = { urgente: 0, alta: 1, media: 2, baja: 3 };

export const avance = (s: Solicitud) => {
  const total = s.productos.reduce((a, p) => a + p.cantidad, 0);
  const hecho = s.productos.reduce((a, p) => a + Math.min(p.entregado, p.cantidad), 0);
  return total ? hecho / total : 0;
};

export function SolicitudesScreen({ ir }: { ir: Navegar }) {
  const solicitudes = usarCarga<Pagina<Solicitud>>('/solicitudes?limit=100');
  const [filtro, setFiltro] = useState('atender');

  const visibles = useMemo(
    () =>
      (solicitudes.datos?.data ?? [])
        .filter((s) => {
          if (filtro === 'atender') return ['pendiente', 'aprobada', 'parcial'].includes(s.estado);
          if (filtro === 'pendiente') return s.estado === 'pendiente';
          if (filtro === 'cerradas') return ['entregada', 'rechazada', 'cancelada'].includes(s.estado);
          return true;
        })
        .sort((a, b) => (ORDEN_PRIORIDAD[a.prioridad] ?? 9) - (ORDEN_PRIORIDAD[b.prioridad] ?? 9)),
    [solicitudes.datos, filtro],
  );

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      refreshControl={<RefreshControl refreshing={solicitudes.cargando} onRefresh={solicitudes.cargar} />}
    >
      <Boton texto="Ver entregas realizadas" secundario onPress={() => ir({ pantalla: 'entregas' })} />
      <Chips opciones={FILTROS} valor={filtro} onChange={setFiltro} mostrar={(f) => f.nombre} />
      <Error texto={solicitudes.error} />
      {!solicitudes.cargando && visibles.length === 0 ? <Vacio texto="No hay solicitudes con este filtro." /> : null}
      {visibles.map((s) => {
        const e = ESTADO_SOLICITUD[s.estado] ?? { texto: s.estado, color: colores.suave };
        const p = PRIORIDAD[s.prioridad] ?? { texto: s.prioridad, color: colores.suave };
        return (
          <Pressable
            key={s._id}
            accessibilityRole="button"
            onPress={() => ir({ pantalla: 'solicitud', solicitudId: s._id })}
            style={({ pressed }) => [estilos.tarjeta, { gap: 8 }, pressed && { opacity: 0.8 }]}
          >
            <Text style={{ fontSize: 16, fontWeight: '700', color: colores.texto }}>{beneficiario(s)}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              <Insignia texto={e.texto} color={e.color} />
              <Insignia texto={p.texto} color={p.color} />
            </View>
            <Text style={estilos.suave}>
              {s.productos.map((x) => x.productoId?.nombre).join(', ')}
              {s.fechaRequerida ? ` · para el ${fecha(s.fechaRequerida)}` : ''}
            </Text>
            {s.estado === 'parcial' || s.estado === 'entregada' ? <Barra valor={avance(s)} /> : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

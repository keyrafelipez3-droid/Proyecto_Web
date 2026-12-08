import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usarCarga } from '../../lib/usarCarga';
import { fecha, fechaHora, puedeEntregar, TIPO_MOVIMIENTO, vencimiento } from '../../lib/formato';
import { Barra, Boton, colores, Error, estilos, Insignia, Vacio } from '../../ui';
import type { Navegar } from '../../navegacion';
import type { Lote } from './LotesScreen';

interface Historia {
  lote: Lote;
  origen?: {
    tipo: string;
    fecha?: string;
    punto?: string;
    pesoKg?: number;
    donante?: string;
    proveedor?: string;
    recibio?: string;
  } | null;
  movimientos: { _id: string; tipo: string; cantidad: number; motivo?: string; fecha: string; responsableId?: { nombre: string } }[];
  entregas: { _id: string; codigo: string; fecha: string; cantidad: number; personas?: number; beneficiario?: string }[];
  cuadra: boolean;
  sumaMovimientos: number;
}

function Paso({ icono, color, titulo, detalle, ultimo }: { icono: keyof typeof Ionicons.glyphMap; color: string; titulo: string; detalle: string; ultimo?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ alignItems: 'center' }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: `${color}1A`, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icono} size={18} color={color} />
        </View>
        {ultimo ? null : <View style={{ width: 2, flex: 1, backgroundColor: colores.borde, marginVertical: 2 }} />}
      </View>
      <View style={{ flex: 1, paddingBottom: ultimo ? 0 : 14 }}>
        <Text style={{ fontWeight: '700', color: colores.texto }}>{titulo}</Text>
        <Text style={estilos.suave}>{detalle}</Text>
      </View>
    </View>
  );
}

export function LoteDetalleScreen({ loteId, rol, ir }: { loteId: string; rol: string; ir: Navegar }) {
  const historia = usarCarga<Historia>(`/lotes/${loteId}/historia`);
  const h = historia.datos;
  const l = h?.lote;
  const v = vencimiento(l?.vencimiento);
  const unidad = l?.productoId?.unidad ?? '';

  return (
    <ScrollView
      style={estilos.pantalla}
      contentContainerStyle={estilos.contenido}
      refreshControl={<RefreshControl refreshing={historia.cargando} onRefresh={historia.cargar} />}
    >
      <Error texto={historia.error} />
      {l ? (
        <>
          <View style={[estilos.tarjeta, { gap: 8 }]}>
            <Text style={estilos.suave}>{l.codigo}</Text>
            <Text style={estilos.titulo}>{l.productoId?.nombre}</Text>
            <Text style={{ fontSize: 28, fontWeight: '800', color: colores.verde }}>
              {l.disponible} <Text style={{ fontSize: 16, color: colores.suave }}>de {l.cantidad} {unidad}</Text>
            </Text>
            <Barra valor={l.cantidad ? l.disponible / l.cantidad : 0} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Insignia texto={v.texto} color={v.color} />
              <Insignia texto={l.ubicacionId?.nombre ?? 'Sin ubicación'} color="#2563a8" />
              <Insignia texto={h.cuadra ? 'Stock verificado' : 'Stock no cuadra'} color={h.cuadra ? colores.verde : colores.peligro} />
              {l.retenido ? <Insignia texto="Retenido por un retiro: no entregar" color={colores.peligro} /> : null}
              {l.tipoFecha === 'consumo_preferente' ? <Insignia texto="Consumo preferente" color={colores.naranja} /> : null}
              {l.loteFabricante ? <Insignia texto={`Lote fabricante ${l.loteFabricante}`} color={colores.suave} /> : null}
            </View>
          </View>

          {puedeEntregar(rol) && l.disponible > 0 ? (
            <Boton texto="Registrar merma, salida o traslado" onPress={() => ir({ pantalla: 'movimiento', loteId: l._id, codigo: l.codigo })} />
          ) : null}

          <Text style={estilos.subtitulo}>Recorrido</Text>
          <View style={estilos.tarjeta}>
            {h.origen ? (
              <Paso
                icono="heart"
                color={colores.primario}
                titulo={h.origen.tipo === 'donacion' ? `Donado por ${h.origen.donante ?? 'un donante'}` : `Comprado a ${h.origen.proveedor ?? 'un proveedor'}`}
                detalle={[fecha(h.origen.fecha), h.origen.punto, h.origen.pesoKg ? `${h.origen.pesoKg} kg en total` : '', h.origen.recibio ? `recibió ${h.origen.recibio}` : '']
                  .filter(Boolean)
                  .join(' · ')}
                ultimo={h.movimientos.length === 0}
              />
            ) : null}
            {h.movimientos.map((m, i) => {
              const t = TIPO_MOVIMIENTO[m.tipo] ?? { texto: m.tipo, color: colores.suave, signo: '' };
              return (
                <Paso
                  key={m._id}
                  icono={m.tipo === 'entrada' ? 'arrow-down' : m.tipo === 'traslado' ? 'swap-horizontal' : 'arrow-up'}
                  color={t.color}
                  titulo={`${t.texto}${m.tipo === 'traslado' ? '' : ` ${t.signo}${Math.abs(m.cantidad)} ${unidad}`}`}
                  detalle={[fechaHora(m.fecha), m.responsableId?.nombre, m.motivo].filter(Boolean).join(' · ')}
                  ultimo={i === h.movimientos.length - 1}
                />
              );
            })}
          </View>

          <Text style={estilos.subtitulo}>Entregas con este lote</Text>
          {h.entregas.length === 0 ? <Vacio texto="Este lote todavía no se entregó." /> : null}
          {h.entregas.map((e) => (
            <View key={e._id} style={[estilos.tarjeta, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
              <Ionicons name="gift-outline" size={22} color={colores.verde} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colores.texto }}>{e.beneficiario}</Text>
                <Text style={estilos.suave}>
                  {e.codigo} · {fecha(e.fecha)}
                  {e.personas ? ` · ${e.personas} personas` : ''}
                </Text>
              </View>
              <Text style={{ fontWeight: '800', color: colores.texto }}>
                {e.cantidad} {unidad}
              </Text>
            </View>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

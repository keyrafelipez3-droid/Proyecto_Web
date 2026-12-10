import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pagina } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { fechaHora } from '../../lib/formato';
import { Boton, Chips, colores, Error, estilos, Insignia, Vacio } from '../../ui';
import type { Navegar } from '../../navegacion';
import { Conversacion, esBanco, temaDe } from './mensajes';

const FILTROS = [
  { _id: 'abierta', nombre: 'Abiertas' },
  { _id: 'cerrada', nombre: 'Resueltas' },
  { _id: 'todas', nombre: 'Todas' },
];

export function MensajesScreen({ rol, ir }: { rol: string; ir: Navegar }) {
  const [filtro, setFiltro] = useState('abierta');
  const ruta = `/conversaciones?limit=50${filtro === 'todas' ? '' : `&estado=${filtro}`}`;
  const lista = usarCarga<Pagina<Conversacion>>(ruta);
  const banco = esBanco(rol);

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} refreshControl={<RefreshControl refreshing={lista.cargando} onRefresh={lista.cargar} />}>
      <Text style={estilos.suave}>
        {banco
          ? 'Mensajes de organizaciones, donantes y voluntarios. Los que esperan respuesta aparecen en negrita.'
          : 'Escribe al Banco un reclamo, un pedido urgente, una duda o una sugerencia. Te avisamos cuando respondan.'}
      </Text>
      {!banco ? <Boton texto="+ Escribir al Banco" onPress={() => ir({ pantalla: 'nuevaConversacion' })} /> : null}
      <Chips opciones={FILTROS} valor={filtro} onChange={setFiltro} mostrar={(o) => o.nombre} />
      <Error texto={lista.error} />
      {lista.datos?.data.length === 0 ? <Vacio texto={filtro === 'abierta' ? 'No hay conversaciones abiertas.' : 'No hay conversaciones.'} /> : null}
      {lista.datos?.data.map((c) => {
        const t = temaDe(c.tema);
        const ultimo = c.mensajes?.[c.mensajes.length - 1];
        return (
          <Pressable
            key={c._id}
            accessibilityRole="button"
            accessibilityLabel={`${t.nombre}: ${c.asunto}${c.sinLeer ? ', sin leer' : ''}`}
            onPress={() => ir({ pantalla: 'conversacion', conversacionId: c._id })}
            style={({ pressed }) => [estilos.tarjeta, { gap: 6 }, pressed && { opacity: 0.8 }]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Insignia texto={t.nombre} color={t.color} />
              {c.estado === 'cerrada' ? <Insignia texto="Resuelta" color={colores.suave} /> : null}
              <View style={{ flex: 1 }} />
              {c.sinLeer ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colores.primario }} /> : null}
            </View>
            <Text style={{ fontSize: 16, fontWeight: c.sinLeer ? '800' : '600', color: colores.texto }}>{c.asunto}</Text>
            {banco ? <Text style={estilos.suave}>{c.entidad ? `${c.entidad} · ${c.personaNombre}` : c.personaNombre}</Text> : null}
            {ultimo ? (
              <Text style={estilos.texto} numberOfLines={2}>
                {ultimo.deBanco && !banco ? 'Banco' : ultimo.nombre}: {ultimo.texto}
              </Text>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="time-outline" size={14} color={colores.suave} />
              <Text style={estilos.suave}>{fechaHora(c.ultimoMensaje)}</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

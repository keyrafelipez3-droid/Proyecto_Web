import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { api, GuardadoSinConexion } from '../../lib/api';
import { usarCarga } from '../../lib/usarCarga';
import { Evidencia, Evidencias } from '../../componentes/Evidencias';
import { beneficiario } from '../../lib/formato';
import { Boton, Campo, colores, Error, estilos } from '../../ui';
import type { Navegar } from '../../navegacion';
import type { Solicitud } from './SolicitudesScreen';

interface Stock {
  productoId: string;
  disponible: number;
}

const TELEFONO = /^([67]\d{7}|\d{7})$/;

export function EntregarScreen({
  solicitudId,
  ir,
  avisar,
}: {
  solicitudId: string;
  ir: Navegar;
  avisar: (titulo: string, detalle?: string) => void;
}) {
  const solicitud = usarCarga<Solicitud>(`/solicitudes/${solicitudId}`);
  const stock = usarCarga<Stock[]>('/lotes/stock');
  const [nombre, setNombre] = useState('');
  const [ci, setCi] = useState('');
  const [telefono, setTelefono] = useState('');
  const [personas, setPersonas] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [acta, setActa] = useState<Evidencia[]>([]);
  const s = solicitud.datos;

  const faltan = (s?.productos ?? [])
    .map((p) => {
      const falta = Math.max(0, p.cantidad - p.entregado);
      const hay = stock.datos?.find((x) => x.productoId === p.productoId?._id)?.disponible ?? 0;
      return { ...p, falta, hay, sale: Math.min(falta, hay) };
    })
    .filter((p) => p.falta > 0);

  const guardar = async () => {
    if (nombre.trim().length < 3) return setError('Escribe el nombre de quien recibe.');
    if (telefono && !TELEFONO.test(telefono.trim())) return setError('El teléfono debe tener 8 dígitos (celular, empieza en 6 o 7) o 7 dígitos (fijo).');
    const n = personas ? Number(personas) : undefined;
    if (n !== undefined && (!Number.isInteger(n) || n < 0)) return setError('Las personas deben ser un número entero.');
    if (acta.some((a) => a.subiendo)) return setError('Espera a que termine de subir el acta.');
    const comprobanteId = acta.find((a) => a.id)?.id;
    setGuardando(true);
    setError('');
    try {
      const r = await api<{ entrega: { codigo: string }; solicitud: { estado: string } }>('/entregas', {
        method: 'POST',
        body: {
          solicitudId,
          recibidoPor: { nombre: nombre.trim(), ...(ci.trim() ? { ci: ci.trim() } : {}), ...(telefono.trim() ? { telefono: telefono.trim() } : {}) },
          ...(n !== undefined ? { personas: n } : {}),
          ...(observaciones.trim() ? { observaciones: observaciones.trim() } : {}),
          ...(comprobanteId ? { comprobanteId } : {}),
        },
        sinConexion: `Entrega a ${beneficiario(s ?? undefined)} (recibió ${nombre.trim()})`,
      });
      avisar('Entrega registrada', `Comprobante ${r.entrega.codigo}${r.solicitud.estado === 'parcial' ? ' · quedó pendiente una parte' : ''}`);
      ir({ pantalla: 'solicitud', solicitudId });
    } catch (e) {
      if (e instanceof GuardadoSinConexion) {
        avisar('Entrega guardada sin señal', 'Se registrará cuando vuelva la conexión; ahí se descuenta el stock y se genera el comprobante.');
        ir({ pantalla: 'solicitud', solicitudId });
        return;
      }
      setError((e as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView style={estilos.pantalla} contentContainerStyle={estilos.contenido} keyboardShouldPersistTaps="handled">
      <Text style={estilos.titulo}>{beneficiario(s ?? undefined)}</Text>
      <Text style={estilos.suave}>El sistema elige solo los lotes que vencen primero y nunca usa lotes vencidos.</Text>
      <Text style={estilos.subtitulo}>Lo que se va a entregar</Text>
      <View style={estilos.tarjeta}>
        {faltan.map((p) => (
          <View key={p.productoId?._id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
            <Text style={{ color: colores.texto, fontWeight: '600' }}>{p.productoId?.nombre}</Text>
            <Text style={{ color: p.sale < p.falta ? colores.naranja : colores.verde, fontWeight: '700' }}>
              {p.sale} de {p.falta} {p.productoId?.unidad}
            </Text>
          </View>
        ))}
        {faltan.some((p) => p.sale < p.falta) ? (
          <Text style={[estilos.suave, { color: '#9a5b00', marginTop: 6 }]}>
            Lo que no alcance queda pendiente y la solicitud pasa a “entregada en parte”.
          </Text>
        ) : null}
      </View>
      <Text style={estilos.subtitulo}>Quién recibe</Text>
      <Campo etiqueta="Nombre completo" value={nombre} onChangeText={setNombre} placeholder="Ej.: María Quispe Rojas" />
      <View style={estilos.fila}>
        <Campo etiqueta="CI (opcional)" value={ci} onChangeText={setCi} placeholder="5544332 CB" />
        <Campo etiqueta="Teléfono (opcional)" value={telefono} onChangeText={setTelefono} keyboardType="phone-pad" placeholder="71234567" />
      </View>
      <Campo etiqueta="Personas beneficiadas" value={personas} onChangeText={setPersonas} keyboardType="number-pad" placeholder="Ej.: 45" />
      <Campo etiqueta="Observaciones (opcional)" value={observaciones} onChangeText={setObservaciones} multiline />
      <Evidencias tabla="entregas" titulo="Acta firmada (foto o PDF)" maximo={1} conVideo={false} onCambio={setActa} />
      <Error texto={error || solicitud.error || stock.error} />
      <Boton texto="Registrar entrega" onPress={guardar} cargando={guardando} deshabilitado={!s || faltan.length === 0} />
    </ScrollView>
  );
}

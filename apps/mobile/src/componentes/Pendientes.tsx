import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { alMostrarCopia, sincronizar } from '../lib/api';
import { cola, Pendiente } from '../lib/cola';
import { colores } from '../ui';

/** Franja de "sin señal": envíos guardados en el teléfono, botón para enviarlos y aviso de datos guardados. */
export function Pendientes({ avisar }: { avisar: (titulo: string, detalle?: string) => void }) {
  const [lista, setLista] = useState<Pendiente[]>([]);
  const [copia, setCopia] = useState<number | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => cola.suscribir(setLista), []);
  useEffect(() => {
    alMostrarCopia((t) => setCopia(t));
    return () => alMostrarCopia(null);
  }, []);

  const enviar = async (silencioso = false) => {
    setEnviando(true);
    const r = await sincronizar();
    setEnviando(false);
    if (r.enviados) setCopia(null);
    if (!silencioso || r.enviados || r.conError) {
      if (r.sinSenal && !r.enviados) avisar('Sigue sin señal', 'Lo pendiente se enviará solo cuando vuelva la conexión.');
      else if (r.enviados) avisar('Enviado', `${r.enviados} registro(s) guardados sin señal ya están en el sistema.${r.conError ? ` ${r.conError} con problemas.` : ''}`);
      else if (r.conError) avisar('Hay envíos con problemas', 'Revísalos en la franja amarilla.');
    }
  };

  // Al abrir la app y cada minuto mientras haya algo pendiente
  useEffect(() => {
    if (!lista.some((p) => !p.error)) return;
    const t = setInterval(() => enviar(true), 60_000);
    return () => clearInterval(t);
  }, [lista.length]);
  useEffect(() => {
    enviar(true);
  }, []);

  if (!lista.length && !copia) return null;
  const conError = lista.filter((p) => p.error);
  return (
    <View style={{ backgroundColor: conError.length ? colores.peligroClaro : '#fff4dc', borderBottomWidth: 1, borderColor: colores.borde, paddingHorizontal: 14, paddingVertical: 8, gap: 6 }}>
      <Pressable accessibilityRole="button" onPress={() => setAbierto((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name={lista.length ? 'cloud-upload-outline' : 'cloud-offline-outline'} size={20} color={colores.texto} />
        <Text style={{ flex: 1, fontSize: 14, color: colores.texto }}>
          {lista.length
            ? `${lista.length} envío(s) guardados sin señal${conError.length ? `, ${conError.length} con problemas` : ''}`
            : `Sin señal: ves los datos guardados el ${new Date(copia ?? 0).toLocaleString('es-BO')}`}
        </Text>
        {lista.length ? (
          <Pressable accessibilityRole="button" onPress={() => enviar()} disabled={enviando} hitSlop={8}>
            <Text style={{ color: colores.primario, fontWeight: '700' }}>{enviando ? 'Enviando…' : 'Enviar ahora'}</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => setCopia(null)} hitSlop={8}>
            <Ionicons name="close" size={18} color={colores.suave} />
          </Pressable>
        )}
      </Pressable>
      {abierto
        ? lista.map((p) => (
            <View key={p.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Text style={{ flex: 1, fontSize: 13, color: p.error ? colores.peligro : colores.suave }}>
                {new Date(p.creado).toLocaleString('es-BO')} · {p.descripcion}
                {p.error ? ` — ${p.error}` : ''}
              </Text>
              {p.error ? (
                <Pressable accessibilityRole="button" onPress={() => cola.quitar(p.id)} hitSlop={8}>
                  <Text style={{ color: colores.peligro, fontWeight: '700' }}>Descartar</Text>
                </Pressable>
              ) : null}
            </View>
          ))
        : null}
    </View>
  );
}

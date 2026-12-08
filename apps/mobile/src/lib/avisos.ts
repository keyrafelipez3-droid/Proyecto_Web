import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from './api';
import type { Ruta } from '../navegacion';

export type NivelAviso = 'peligro' | 'atencion' | 'info' | 'ok';

export interface AvisoPanel {
  clave: string;
  nivel: NivelAviso;
  texto: string;
  detalle?: string;
  enlace: string;
  fecha?: string | null;
  sinLeer?: boolean;
}

export interface GrupoAvisos {
  tema: string;
  titulo: string;
  items: AvisoPanel[];
}

/** Cada cuánto se vuelve a preguntar a la API (igual que la campana de la web, un poco más espaciado para cuidar la batería). */
const CADA_MS = 60_000;
const clave = (usuarioId: string) => `bab_avisos_vistos_${usuarioId}`;

async function leerVistos(usuarioId: string): Promise<Set<string>> {
  try {
    return new Set(JSON.parse((await AsyncStorage.getItem(clave(usuarioId))) || '[]') as string[]);
  } catch {
    return new Set();
  }
}

/**
 * Avisos del panel (GET /avisos/panel), los mismos de la campana de la web. "Nuevos" son los que la persona
 * todavía no vio en este teléfono; al abrir la pantalla de avisos se marcan todos como vistos.
 */
export function usarAvisos(usuarioId: string | null) {
  const [grupos, setGrupos] = useState<GrupoAvisos[]>([]);
  const [nuevos, setNuevos] = useState(0);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const ultimo = useRef<GrupoAvisos[]>([]);

  const contar = useCallback(
    async (lista: GrupoAvisos[]) => {
      if (!usuarioId) return;
      const vistos = await leerVistos(usuarioId);
      setNuevos(lista.flatMap((g) => g.items).filter((a) => !vistos.has(a.clave)).length);
    },
    [usuarioId],
  );

  const cargar = useCallback(async () => {
    if (!usuarioId) return;
    setCargando(true);
    try {
      const r = await api<{ grupos: GrupoAvisos[] }>('/avisos/panel');
      ultimo.current = r.grupos ?? [];
      setGrupos(ultimo.current);
      setError('');
      await contar(ultimo.current);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }, [contar, usuarioId]);

  const marcarVistos = useCallback(async () => {
    if (!usuarioId) return;
    const claves = ultimo.current.flatMap((g) => g.items.map((a) => a.clave));
    // Solo se guardan las claves vigentes: la lista no crece sin fin
    await AsyncStorage.setItem(clave(usuarioId), JSON.stringify(claves.slice(-300)));
    setNuevos(0);
    // Las notificaciones guardadas también quedan leídas en la API (como en la web)
    if (ultimo.current.some((g) => g.tema === 'notificaciones' && g.items.some((a) => a.sinLeer))) {
      api('/avisos/leer-todos', { method: 'PATCH' }).catch(() => undefined);
    }
  }, [usuarioId]);

  useEffect(() => {
    if (!usuarioId) {
      ultimo.current = [];
      setGrupos([]);
      setNuevos(0);
      return;
    }
    cargar();
    const t = setInterval(() => {
      if (AppState.currentState === 'active') cargar();
    }, CADA_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && cargar());
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [cargar, usuarioId]);

  return { grupos, nuevos, error, cargando, cargar, marcarVistos };
}

export type Avisos = ReturnType<typeof usarAvisos>;

const PERSONAL = ['administrador', 'coordinador', 'voluntario'];

/** Traduce el enlace de la web (por ejemplo /solicitudes/123) a la pantalla del teléfono. */
export function destinoDeEnlace(enlace: string | undefined, rol: string): Ruta {
  if (!enlace) return { pantalla: 'inicio' };
  const conv = /^\/mensajes\?c=([a-f0-9]{24})/.exec(enlace);
  if (conv) return { pantalla: 'conversacion', conversacionId: conv[1] };
  if (enlace.startsWith('/mensajes')) return { pantalla: 'mensajes' };
  if (!PERSONAL.includes(rol)) return { pantalla: 'inicio' };
  const sol = /^\/solicitudes\/([a-f0-9]{24})/.exec(enlace);
  if (sol) return { pantalla: 'solicitud', solicitudId: sol[1] };
  if (enlace.startsWith('/solicitudes')) return { pantalla: 'solicitudes' };
  const lote = /^\/lotes\/([a-f0-9]{24})/.exec(enlace);
  if (lote) return { pantalla: 'lote', loteId: lote[1] };
  if (enlace.startsWith('/lotes')) return { pantalla: 'lotes' };
  if (enlace.startsWith('/temperaturas')) return { pantalla: 'temperaturas' };
  if (enlace.startsWith('/donaciones')) return { pantalla: 'recepcion' };
  if (enlace.startsWith('/entregas')) return { pantalla: 'entregas' };
  return { pantalla: 'inicio' };
}

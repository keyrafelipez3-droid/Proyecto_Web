import AsyncStorage from '@react-native-async-storage/async-storage';
import { cache, cola } from './cola';

export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.50:3001/api';
/** Página web del sistema (para "olvidé mi contraseña"). */
export const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL || 'https://bab-web-five.vercel.app';

const CLAVE_TOKEN = 'bab_token';
const CLAVE_USUARIO = 'bab_usuario';

export interface UsuarioSesion {
  _id: string;
  nombre: string;
  email: string;
  rol: string;
  /** true mientras la persona no aceptó la versión vigente de los términos y condiciones. */
  terminosPendientes?: boolean;
  dosPasos?: boolean;
  /** Foto de perfil (enlace https) */
  foto?: string | null;
}

let avisarTerminosPendientes: (() => void) | null = null;
/** La app registra aquí qué hacer si la API responde que faltan aceptar los términos. */
export function alFaltarTerminos(fn: (() => void) | null) {
  avisarTerminosPendientes = fn;
}

export interface Pagina<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

let tokenEnMemoria: string | null = null;

export const sesion = {
  async cargar(): Promise<UsuarioSesion | null> {
    tokenEnMemoria = await AsyncStorage.getItem(CLAVE_TOKEN);
    const u = await AsyncStorage.getItem(CLAVE_USUARIO);
    return tokenEnMemoria && u ? (JSON.parse(u) as UsuarioSesion) : null;
  },
  async guardar(token: string, usuario: UsuarioSesion) {
    tokenEnMemoria = token;
    await AsyncStorage.multiSet([
      [CLAVE_TOKEN, token],
      [CLAVE_USUARIO, JSON.stringify(usuario)],
    ]);
  },
  async actualizarUsuario(usuario: UsuarioSesion) {
    await AsyncStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
  },
  async cerrar() {
    tokenEnMemoria = null;
    await AsyncStorage.multiRemove([CLAVE_TOKEN, CLAVE_USUARIO]);
    // Otra persona puede usar el teléfono: no quedan datos ni envíos de la sesión anterior
    await cache.borrarTodo();
    await cola.vaciar();
  },
};

function mensajeDe(data: unknown, status: number): string {
  const m = (data as { message?: string | string[] } | null)?.message;
  if (Array.isArray(m)) return m.join('. ');
  if (typeof m === 'string') return m;
  return `Error ${status}`;
}

/** No hay señal o la API no responde. */
export class SinConexion extends Error {}
/** No había señal: el envío quedó guardado en el teléfono y se mandará solo al volver la conexión. */
export class GuardadoSinConexion extends Error {}

/** Se llama cuando una consulta se respondió con la copia guardada (sin señal). */
let alUsarCopia: ((fecha: number) => void) | null = null;
export function alMostrarCopia(fn: ((fecha: number) => void) | null) {
  alUsarCopia = fn;
}

async function pedir(ruta: string, opciones: { method?: string; body?: unknown }) {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${ruta}`, {
      method: opciones.method || 'GET',
      headers: {
        ...(opciones.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(tokenEnMemoria ? { Authorization: `Bearer ${tokenEnMemoria}` } : {}),
      },
      body: opciones.body !== undefined ? JSON.stringify(opciones.body) : undefined,
    });
  } catch {
    throw new SinConexion(`No se pudo conectar con la API (${API_URL}). Revisa la señal o el Wi-Fi.`);
  }
  const data = await res.json().catch(() => null);
  return { res, data };
}

/**
 * Llama a la API. Sin señal: las consultas devuelven la última copia guardada y los envíos marcados con
 * `sinConexion` (recibir, movimientos, entregas, temperaturas) se guardan en la cola del teléfono.
 */
export async function api<T = unknown>(ruta: string, opciones: { method?: string; body?: unknown; sinConexion?: string } = {}): Promise<T> {
  const metodo = opciones.method || 'GET';
  let r: { res: Response; data: unknown };
  try {
    r = await pedir(ruta, opciones);
  } catch (e) {
    if (!(e instanceof SinConexion)) throw e;
    if (metodo === 'GET') {
      const copia = await cache.leer<T>(ruta);
      if (copia) {
        alUsarCopia?.(copia.t);
        return copia.datos;
      }
    } else if (opciones.sinConexion) {
      await cola.agregar({ ruta, method: metodo, body: opciones.body, descripcion: opciones.sinConexion });
      throw new GuardadoSinConexion('Sin señal: se guardó en el teléfono y se enviará solo cuando vuelva la conexión.');
    }
    throw e;
  }
  const { res, data } = r;
  if (res.status === 403 && /términos y condiciones/.test(mensajeDe(data, res.status))) avisarTerminosPendientes?.();
  if (!res.ok) throw new Error(mensajeDe(data, res.status));
  if (metodo === 'GET') cache.guardar(ruta, data);
  return data as T;
}

/**
 * Para listas de opciones (productos, donantes, ubicaciones): la API entrega como máximo 100 por
 * página, así que se piden todas las páginas. Con más de 100, los últimos no se podían elegir.
 */
export async function apiTodas<T>(ruta: string): Promise<Pagina<T>> {
  const sep = ruta.includes('?') ? '&' : '?';
  const data: T[] = [];
  let total = 0;
  for (let page = 1; page <= 20; page++) {
    const r = await api<Pagina<T>>(`${ruta}${sep}limit=100&page=${page}`);
    data.push(...r.data);
    total = r.total;
    if (data.length >= r.total || r.data.length === 0) break;
  }
  return { data, total, page: 1, limit: data.length };
}

let sincronizando = false;
/** Envía en orden lo pendiente. Se detiene si sigue sin señal; si la API rechaza uno, lo marca y sigue. */
export async function sincronizar(): Promise<{ enviados: number; conError: number; sinSenal: boolean }> {
  if (sincronizando || !tokenEnMemoria) return { enviados: 0, conError: 0, sinSenal: false };
  sincronizando = true;
  let enviados = 0;
  let conError = 0;
  try {
    for (const p of await cola.listar()) {
      if (p.error) {
        conError++;
        continue;
      }
      try {
        const { res, data } = await pedir(p.ruta, { method: p.method, body: p.body });
        if (res.ok) {
          await cola.quitar(p.id);
          enviados++;
        } else if (res.status === 401) {
          break;
        } else {
          await cola.marcarError(p.id, mensajeDe(data, res.status));
          conError++;
        }
      } catch {
        return { enviados, conError, sinSenal: true };
      }
    }
  } finally {
    sincronizando = false;
  }
  return { enviados, conError, sinSenal: false };
}

export const EXTENSIONES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'video/mp4': 'mp4',
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
};

export async function subirArchivo(uri: string, tabla: string, mimeType: string, nombre?: string) {
  const form = new FormData();
  form.append('tabla', tabla);
  form.append('archivo', {
    uri,
    name: nombre || `${tabla}-${Date.now()}.${EXTENSIONES[mimeType] ?? 'jpg'}`,
    type: mimeType,
  } as unknown as Blob);
  let res: Response;
  try {
    res = await fetch(`${API_URL}/archivos`, {
      method: 'POST',
      headers: tokenEnMemoria ? { Authorization: `Bearer ${tokenEnMemoria}` } : {},
      body: form,
    });
  } catch {
    throw new Error('No se pudo subir el archivo. Revisa la conexión.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(mensajeDe(data, res.status));
  return data as { _id: string; url: string };
}

export function subirFoto(uri: string, tabla: string, mimeType = 'image/jpeg') {
  return subirArchivo(uri, tabla, mimeType === 'image/png' ? 'image/png' : 'image/jpeg');
}

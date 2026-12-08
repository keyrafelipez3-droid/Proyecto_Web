import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.50:3001/api';

const CLAVE_TOKEN = 'bab_token';
const CLAVE_USUARIO = 'bab_usuario';

export interface UsuarioSesion {
  _id: string;
  nombre: string;
  email: string;
  rol: string;
  /** true mientras la persona no aceptó la versión vigente de los términos y condiciones. */
  terminosPendientes?: boolean;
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
  },
};

function mensajeDe(data: unknown, status: number): string {
  const m = (data as { message?: string | string[] } | null)?.message;
  if (Array.isArray(m)) return m.join('. ');
  if (typeof m === 'string') return m;
  return `Error ${status}`;
}

export async function api<T = unknown>(ruta: string, opciones: { method?: string; body?: unknown } = {}): Promise<T> {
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
    throw new Error(`No se pudo conectar con la API (${API_URL}). ¿El teléfono y la PC están en el mismo Wi-Fi?`);
  }
  const data = await res.json().catch(() => null);
  if (res.status === 403 && /términos y condiciones/.test(mensajeDe(data, res.status))) avisarTerminosPendientes?.();
  if (!res.ok) throw new Error(mensajeDe(data, res.status));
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

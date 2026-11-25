import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Cliente de la API para el móvil.
 * En el teléfono no sirve "localhost": EXPO_PUBLIC_API_URL debe tener la IP de la PC,
 * por ejemplo http://192.168.1.50:3001/api (mismo Wi-Fi).
 */
export const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.50:3001/api';

const CLAVE_TOKEN = 'bab_token';
const CLAVE_USUARIO = 'bab_usuario';

export interface UsuarioSesion {
  _id: string;
  nombre: string;
  email: string;
  rol: string;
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
  if (!res.ok) throw new Error(mensajeDe(data, res.status));
  return data as T;
}

/** Sube una foto tomada con la cámara a POST /api/archivos. */
export async function subirFoto(uri: string, tabla: string, mimeType = 'image/jpeg') {
  const extension = mimeType === 'image/png' ? 'png' : 'jpg';
  const form = new FormData();
  form.append('tabla', tabla);
  // React Native acepta { uri, name, type } como archivo dentro de FormData.
  form.append('archivo', { uri, name: `recepcion-${Date.now()}.${extension}`, type: mimeType } as unknown as Blob);
  const res = await fetch(`${API_URL}/archivos`, {
    method: 'POST',
    headers: tokenEnMemoria ? { Authorization: `Bearer ${tokenEnMemoria}` } : {},
    body: form,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(mensajeDe(data, res.status));
  return data as { _id: string; url: string };
}

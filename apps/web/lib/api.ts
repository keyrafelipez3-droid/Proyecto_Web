export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const CLAVE_TOKEN = 'bab_token';
const CLAVE_USUARIO = 'bab_usuario';

export interface UsuarioSesion {
  _id: string;
  nombre: string;
  email: string;
  rol: 'administrador' | 'coordinador' | 'voluntario' | 'donante' | 'organizacion';
  /** Enlace de la foto de perfil (o null para mostrar las iniciales) */
  foto?: string | null;
  /** true mientras la persona no aceptó la versión vigente de los términos y condiciones. */
  terminosPendientes?: boolean;
  /** Verificación en dos pasos (código de una aplicación como Google Authenticator) activa. */
  dosPasos?: boolean;
}

export interface Pagina<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export class ErrorApi extends Error {
  constructor(public status: number, mensaje: string) {
    super(mensaje);
  }
}

export const sesion = {
  token: () => (typeof window === 'undefined' ? null : localStorage.getItem(CLAVE_TOKEN)),
  usuario: (): UsuarioSesion | null => {
    if (typeof window === 'undefined') return null;
    const u = localStorage.getItem(CLAVE_USUARIO);
    if (!u) return null;
    try {
      const dato: unknown = JSON.parse(u);
      if (dato && typeof dato === 'object' && '_id' in dato && 'rol' in dato && 'nombre' in dato) {
        return dato as UsuarioSesion;
      }
    } catch {
      // Una sesión antigua o incompleta no debe dejar la aplicación en blanco.
    }
    localStorage.removeItem(CLAVE_USUARIO);
    localStorage.removeItem(CLAVE_TOKEN);
    return null;
  },
  guardar: (token: string, usuario: UsuarioSesion) => {
    localStorage.setItem(CLAVE_TOKEN, token);
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
  },
  cerrar: () => {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
  },
};

function mensajeDe(data: unknown, status: number): string {
  const m = (data as { message?: string | string[] })?.message;
  if (Array.isArray(m)) return m.join('. ');
  if (typeof m === 'string') return m;
  return `Error ${status}`;
}

export async function api<T = unknown>(
  ruta: string,
  opciones: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const token = sesion.token();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${ruta}`, {
      method: opciones.method || 'GET',
      signal: opciones.signal,
      headers: {
        ...(opciones.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opciones.body !== undefined ? JSON.stringify(opciones.body) : undefined,
    });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    // Sin red o servicio temporalmente inactivo.
    throw new ErrorApi(0, 'No se pudo conectar con el servidor. Revisa la conexión e inténtalo de nuevo.');
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && typeof window !== 'undefined' && !ruta.startsWith('/auth/login')) {
    sesion.cerrar();
    window.location.href = '/login';
  }
  if (res.status === 403 && typeof window !== 'undefined' && /términos y condiciones/.test(mensajeDe(data, res.status))) {
    // La sesión guardada es anterior a los términos vigentes: se muestra la pantalla para aceptarlos.
    const u = sesion.usuario();
    if (token && u && !u.terminosPendientes) {
      sesion.guardar(token, { ...u, terminosPendientes: true });
      window.location.reload();
    }
  }
  if (!res.ok) throw new ErrorApi(res.status, mensajeDe(data, res.status));
  return data as T;
}

export async function subirArchivo(archivo: File, tabla: string) {
  const form = new FormData();
  form.append('tabla', tabla);
  form.append('archivo', archivo);
  const token = sesion.token();
  let res: Response;
  try {
    res = await fetch(`${API_URL}/archivos`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
  } catch {
    throw new ErrorApi(0, 'No se pudo subir el archivo: revisa tu conexión o vuelve a intentar en un minuto.');
  }
  if (res.status === 401 && typeof window !== 'undefined') {
    sesion.cerrar();
    window.location.href = '/login';
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ErrorApi(res.status, mensajeDe(data, res.status));
  return data as { _id: string; url: string; tipo: string; formato: string; nombreOriginal?: string };
}

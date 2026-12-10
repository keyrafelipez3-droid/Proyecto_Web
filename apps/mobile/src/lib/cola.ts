import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Cola de envíos pendientes para trabajar sin señal (bodegas, comedores en zonas rurales).
 * Lo que no se pudo enviar se guarda en el teléfono y se manda en orden cuando vuelve la conexión.
 */
export interface Pendiente {
  id: string;
  ruta: string;
  method: string;
  body?: unknown;
  descripcion: string;
  creado: string;
  /** Mensaje de la API si al sincronizar la rechazó (por ejemplo, ya no hay stock). */
  error?: string;
}

const CLAVE = 'bab_cola';
type Oyente = (pendientes: Pendiente[]) => void;
const oyentes = new Set<Oyente>();
let memoria: Pendiente[] | null = null;

async function leer(): Promise<Pendiente[]> {
  if (memoria) return memoria;
  try {
    memoria = JSON.parse((await AsyncStorage.getItem(CLAVE)) ?? '[]') as Pendiente[];
  } catch {
    memoria = [];
  }
  return memoria;
}

async function escribir(lista: Pendiente[]) {
  memoria = lista;
  await AsyncStorage.setItem(CLAVE, JSON.stringify(lista));
  oyentes.forEach((o) => o(lista));
}

export const cola = {
  listar: leer,
  async agregar(p: Omit<Pendiente, 'id' | 'creado'>) {
    const lista = await leer();
    await escribir([...lista, { ...p, id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, creado: new Date().toISOString() }]);
  },
  async quitar(id: string) {
    await escribir((await leer()).filter((p) => p.id !== id));
  },
  async marcarError(id: string, error: string) {
    await escribir((await leer()).map((p) => (p.id === id ? { ...p, error } : p)));
  },
  async vaciar() {
    await escribir([]);
  },
  suscribir(fn: Oyente) {
    oyentes.add(fn);
    leer().then(fn);
    return () => {
      oyentes.delete(fn);
    };
  },
};

/** Respuestas guardadas de las consultas (GET) para poder ver stock, lotes y solicitudes sin señal. */
const PREFIJO_CACHE = 'bab_cache:';
export const cache = {
  async guardar(ruta: string, datos: unknown) {
    try {
      const texto = JSON.stringify({ t: Date.now(), datos });
      if (texto.length < 400_000) await AsyncStorage.setItem(PREFIJO_CACHE + ruta, texto);
    } catch {
      // sin espacio: no pasa nada, solo no queda copia
    }
  },
  async leer<T>(ruta: string): Promise<{ t: number; datos: T } | null> {
    try {
      const v = await AsyncStorage.getItem(PREFIJO_CACHE + ruta);
      return v ? (JSON.parse(v) as { t: number; datos: T }) : null;
    } catch {
      return null;
    }
  },
  async borrarTodo() {
    const claves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIJO_CACHE));
    if (claves.length) await AsyncStorage.multiRemove(claves);
  },
};

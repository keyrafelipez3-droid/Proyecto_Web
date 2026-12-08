import { useCallback, useEffect, useState } from 'react';
import { api, apiTodas, Pagina } from './api';

/** todas = true: la ruta es una lista paginada y se traen todas sus páginas (para elegir opciones). */
export function usarCarga<T>(ruta: string, todas = false) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setDatos(todas ? ((await apiTodas<unknown>(ruta)) as Pagina<unknown> as T) : await api<T>(ruta));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }, [ruta, todas]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return { datos, error, cargando, cargar };
}

import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

export function usarCarga<T>(ruta: string) {
  const [datos, setDatos] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setDatos(await api<T>(ruta));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  }, [ruta]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return { datos, error, cargando, cargar };
}

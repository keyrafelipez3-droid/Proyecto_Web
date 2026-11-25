'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, sesion, UsuarioSesion } from './api';

interface Contexto {
  usuario: UsuarioSesion | null;
  cargando: boolean;
  entrar: (email: string, password: string) => Promise<void>;
  salir: () => void;
}

const SesionContext = createContext<Contexto | null>(null);

export function SesionProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    setUsuario(sesion.usuario());
    setCargando(false);
  }, []);

  const entrar = useCallback(async (email: string, password: string) => {
    const r = await api<{ access_token: string; usuario: UsuarioSesion }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    sesion.guardar(r.access_token, r.usuario);
    setUsuario(r.usuario);
  }, []);

  const salir = useCallback(() => {
    sesion.cerrar();
    setUsuario(null);
  }, []);

  return (
    <SesionContext.Provider value={{ usuario, cargando, entrar, salir }}>{children}</SesionContext.Provider>
  );
}

export function useSesion() {
  const ctx = useContext(SesionContext);
  if (!ctx) throw new Error('useSesion debe usarse dentro de SesionProvider');
  return ctx;
}

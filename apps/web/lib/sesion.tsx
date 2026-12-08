'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, sesion, UsuarioSesion } from './api';

interface Contexto {
  usuario: UsuarioSesion | null;
  cargando: boolean;
  entrar: (email: string, password: string, codigo?: string) => Promise<{ requiereCodigo?: boolean; mensaje?: string }>;
  salir: () => void;
  terminosAceptados: () => void;
}

const SesionContext = createContext<Contexto | null>(null);

export function SesionProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    setUsuario(sesion.usuario());
    setCargando(false);
  }, []);

  const entrar = useCallback(async (email: string, password: string, codigo?: string) => {
    const r = await api<{ access_token?: string; usuario?: UsuarioSesion; requiereCodigo?: boolean; mensaje?: string }>('/auth/login', {
      method: 'POST',
      body: codigo ? { email, password, codigo } : { email, password },
    });
    // Verificación en dos pasos activa: falta el código de 6 dígitos de la aplicación
    if (r.requiereCodigo || !r.access_token || !r.usuario) return { requiereCodigo: true, mensaje: r.mensaje };
    sesion.guardar(r.access_token, r.usuario);
    setUsuario(r.usuario);
    return {};
  }, []);

  useEffect(() => {
    if (!usuario) return;
    const LIMITE = 30 * 60 * 1000;
    const cerrarPorInactividad = () => {
      sesion.cerrar();
      setUsuario(null);
      window.location.href = '/login?motivo=inactividad';
    };
    let temporizador = setTimeout(cerrarPorInactividad, LIMITE);
    const reiniciar = () => {
      clearTimeout(temporizador);
      temporizador = setTimeout(cerrarPorInactividad, LIMITE);
    };
    const eventos = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    eventos.forEach((e) => window.addEventListener(e, reiniciar, { passive: true }));
    return () => {
      clearTimeout(temporizador);
      eventos.forEach((e) => window.removeEventListener(e, reiniciar));
    };
  }, [usuario]);

  const terminosAceptados = useCallback(() => {
    const t = sesion.token();
    setUsuario((u) => {
      if (!u || !t) return u;
      const nuevo = { ...u, terminosPendientes: false };
      sesion.guardar(t, nuevo);
      return nuevo;
    });
  }, []);

  const salir = useCallback(() => {
    sesion.cerrar();
    setUsuario(null);
  }, []);

  return (
    <SesionContext.Provider value={{ usuario, cargando, entrar, salir, terminosAceptados }}>{children}</SesionContext.Provider>
  );
}

export function useSesion() {
  const ctx = useContext(SesionContext);
  if (!ctx) throw new Error('useSesion debe usarse dentro de SesionProvider');
  return ctx;
}

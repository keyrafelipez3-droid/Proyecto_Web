'use client';

import { useSyncExternalStore } from 'react';

/** Preferencias de cada navegador: tema claro u oscuro, sonido de avisos y panel de avisos fijo. */
export interface Preferencias {
  tema: 'claro' | 'oscuro' | 'sistema';
  sonido: boolean;
  panelFijo: boolean;
}

import { CLAVE_PREFERENCIAS as CLAVE } from './tema-script';
const POR_DEFECTO: Preferencias = { tema: 'claro', sonido: true, panelFijo: false };
const oyentes = new Set<() => void>();
let cache: Preferencias | null = null;

function leer(): Preferencias {
  if (cache) return cache;
  if (typeof window === 'undefined') return POR_DEFECTO;
  try {
    cache = { ...POR_DEFECTO, ...(JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<Preferencias>) };
  } catch {
    cache = POR_DEFECTO;
  }
  return cache;
}

export function aplicarTema(tema = leer().tema) {
  if (typeof document === 'undefined') return;
  const oscuro = tema === 'oscuro' || (tema === 'sistema' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.tema = oscuro ? 'oscuro' : 'claro';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', oscuro ? '#17100b' : '#2e1f16');
}

export function guardarPreferencias(cambios: Partial<Preferencias>) {
  cache = { ...leer(), ...cambios };
  localStorage.setItem(CLAVE, JSON.stringify(cache));
  if (cambios.tema) aplicarTema(cache.tema);
  oyentes.forEach((o) => o());
}

export function usePreferencias(): Preferencias {
  return useSyncExternalStore(
    (o) => {
      oyentes.add(o);
      return () => oyentes.delete(o);
    },
    leer,
    () => POR_DEFECTO,
  );
}

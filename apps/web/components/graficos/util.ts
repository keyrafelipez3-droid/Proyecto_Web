'use client';

import { useEffect, useRef, useState } from 'react';

export function useAncho<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setAncho(Math.floor(e.contentRect.width)));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, ancho] as const;
}

/* Se vuelve verdadero la primera vez que el elemento entra en pantalla */
export function useVisto<T extends HTMLElement>(ref: React.RefObject<T | null>) {
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visto) return;
    const obs = new IntersectionObserver(([e]) => e.isIntersecting && setVisto(true), { threshold: 0.25 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, visto]);
  return visto;
}

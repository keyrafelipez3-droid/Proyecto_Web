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

/* Paleta Jucumari para series: se distinguen entre sí y también en escala de grises */
export const COLORES = ['#c02126', '#f39900', '#3f8f3f', '#5a3b28', '#2f6db5', '#b9a99a'];

/* Tope y paso "redondos" para un eje que empieza en cero */
export function escala(max: number, divisiones = 3) {
  if (max <= 0) return { tope: 4, paso: 1 };
  const bruto = max / divisiones;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= bruto) ?? bruto;
  return { tope: paso * Math.ceil((max * 1.08) / paso), paso };
}

export const pctTexto = (v: number) => `${v.toLocaleString('es-BO', { maximumFractionDigits: v > 0 && v < 10 ? 1 : 0 })} %`;

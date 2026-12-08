'use client';

import { useId } from 'react';

/* Mini línea de tendencia para las tarjetas de cifras */
export function Chispa({ valores, color = 'currentColor' }: { valores: number[]; color?: string }) {
  const id = useId();
  if (valores.length < 2) return null;
  const max = Math.max(1, ...valores);
  const w = 120;
  const h = 36;
  const pts = valores.map((v, i) => [(i / (valores.length - 1)) * w, h - 3 - (v / max) * (h - 8)]);
  const linea = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
  return (
    <svg className="g-chispa" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${linea}L${w},${h}L0,${h}Z`} fill={`url(#${id})`} />
      <path d={linea} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

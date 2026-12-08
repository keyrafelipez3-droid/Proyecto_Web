'use client';

import { useRef, useState } from 'react';
import { num } from '@/lib/formato';
import { Tarjeta } from './Tarjeta';
import { useVisto } from './util';

export interface SerieRadar {
  nombre: string;
  color: string;
  valores: number[];
}

/* Telaraña: cada eje es una medida distinta, escalada a su propio máximo, para comparar la "forma" de cada mes */
export function GraficoRadar({ titulo, ayuda, ejes, series }: { titulo: string; ayuda?: string; ejes: string[]; series: SerieRadar[] }) {
  const caja = useRef<HTMLDivElement>(null);
  const visto = useVisto(caja);
  const [activo, setActivo] = useState<number | null>(null);
  const cx = 170;
  const cy = 150;
  const R = 104;
  const n = ejes.length;
  const maximos = ejes.map((_, e) => Math.max(1, ...series.map((s) => s.valores[e] ?? 0)));
  const punto = (e: number, f: number): [number, number] => {
    const a = -Math.PI / 2 + (e / n) * Math.PI * 2;
    return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f];
  };
  const poligono = (f: (e: number) => number) =>
    ejes.map((_, e) => punto(e, f(e)).map((v) => v.toFixed(1)).join(',')).join(' ');

  return (
    <Tarjeta
      titulo={titulo}
      ayuda={ayuda}
      accion={
        <ul className="g-series">
          {series.map((s, i) => (
            <li key={s.nombre} className={activo === i ? 'activo' : undefined} onPointerEnter={() => setActivo(i)} onPointerLeave={() => setActivo(null)}>
              <span className="g-leyenda-punto" style={{ background: s.color }} aria-hidden />
              {s.nombre}
            </li>
          ))}
        </ul>
      }
    >
      {(idTitulo) => (
        <div ref={caja} className="g-radar">
          <table className="sr-only" aria-labelledby={idTitulo}>
            <thead>
              <tr>
                <th>Medida</th>
                {series.map((s) => (
                  <th key={s.nombre}>{s.nombre}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ejes.map((e, i) => (
                <tr key={e}>
                  <th scope="row">{e}</th>
                  {series.map((s) => (
                    <td key={s.nombre}>{num(s.valores[i] ?? 0)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <svg viewBox="0 0 340 300" className={visto ? 'visto' : undefined} aria-hidden>
            {[0.25, 0.5, 0.75, 1].map((f) => (
              <polygon key={f} className="g-radar-red" points={poligono(() => f)} />
            ))}
            {ejes.map((e, i) => {
              const [x, y] = punto(i, 1);
              const [tx, ty] = punto(i, 1.2);
              return (
                <g key={e}>
                  <line className="g-radar-eje" x1={cx} y1={cy} x2={x} y2={y} />
                  <text className="g-eje g-radar-texto" x={tx} y={ty + 5} textAnchor={Math.abs(tx - cx) < 8 ? 'middle' : tx > cx ? 'start' : 'end'}>
                    {e}
                  </text>
                </g>
              );
            })}
            {series.map((s, i) => (
              <g
                key={s.nombre}
                className={`g-radar-serie${activo !== null && activo !== i ? ' atenuado' : ''}`}
                style={{ transitionDelay: `${i * 160}ms`, transformOrigin: `${cx}px ${cy}px` }}
              >
                <polygon points={poligono((e) => (s.valores[e] ?? 0) / maximos[e])} fill={s.color} stroke={s.color} />
                {ejes.map((_, e) => {
                  const [x, y] = punto(e, (s.valores[e] ?? 0) / maximos[e]);
                  return <circle key={e} cx={x} cy={y} r={3.5} fill="#fff" stroke={s.color} />;
                })}
              </g>
            ))}
          </svg>
        </div>
      )}
    </Tarjeta>
  );
}

'use client';

import { useState } from 'react';
import { num } from '@/lib/formato';
import { Tarjeta } from './Tarjeta';
import { escala, useAncho, useVisto } from './util';

export interface Burbuja {
  etiqueta: string;
  x: number;
  y: number;
  z: number;
}

interface Props {
  titulo: string;
  ayuda?: string;
  puntos: Burbuja[];
  ejeX: string;
  ejeY: string;
  ejeZ: string;
  color?: string;
}

/* Dispersión con burbujas: relaciona dos medidas y el tamaño muestra una tercera */
export function GraficoBurbujas({ titulo, ayuda, puntos, ejeX, ejeY, ejeZ, color = 'var(--naranja-oso)' }: Props) {
  const [ref, ancho] = useAncho<HTMLDivElement>();
  const visto = useVisto(ref);
  const [activo, setActivo] = useState<number | null>(null);
  const alto = 260;
  const m = { arriba: 22, derecha: 24, abajo: 46, izquierda: 52 };
  const ex = escala(Math.max(0, ...puntos.map((p) => p.x)), 4);
  const ey = escala(Math.max(0, ...puntos.map((p) => p.y)), 3);
  const zMax = Math.max(1, ...puntos.map((p) => p.z));
  const areaAncho = Math.max(0, ancho - m.izquierda - m.derecha);
  const areaAlto = alto - m.arriba - m.abajo;
  const x = (v: number) => m.izquierda + (v / ex.tope) * areaAncho;
  const y = (v: number) => m.arriba + areaAlto - (v / ey.tope) * areaAlto;
  const r = (v: number) => 7 + Math.sqrt(v / zMax) * 20;
  const marcasX = Array.from({ length: Math.round(ex.tope / ex.paso) + 1 }, (_, i) => i * ex.paso);
  const marcasY = Array.from({ length: Math.round(ey.tope / ey.paso) + 1 }, (_, i) => i * ey.paso);
  /* Las más grandes atrás para que no tapen a las chicas */
  const orden = puntos.map((p, i) => ({ p, i })).sort((a, b) => b.p.z - a.p.z);

  return (
    <Tarjeta titulo={titulo} ayuda={ayuda}>
      {(idTitulo) => (
        <>
          <table className="sr-only" aria-labelledby={idTitulo}>
            <thead>
              <tr>
                <th>Mes</th>
                <th>{ejeX}</th>
                <th>{ejeY}</th>
                <th>{ejeZ}</th>
              </tr>
            </thead>
            <tbody>
              {puntos.map((p) => (
                <tr key={p.etiqueta}>
                  <th scope="row">{p.etiqueta}</th>
                  <td>{num(p.x)}</td>
                  <td>{num(p.y)}</td>
                  <td>{num(p.z)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="g-lienzo" ref={ref} aria-hidden>
            {ancho > 0 ? (
              <svg width={ancho} height={alto} className={visto ? 'visto' : undefined}>
                <defs>
                  <radialGradient id="g-burbuja-luz" cx="35%" cy="30%" r="75%">
                    <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
                    <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
                  </radialGradient>
                </defs>
                {marcasY.map((v) => (
                  <g key={`y${v}`}>
                    <line className="g-rejilla" x1={m.izquierda} x2={ancho - m.derecha} y1={y(v)} y2={y(v)} />
                    <text className="g-eje" x={m.izquierda - 8} y={y(v) + 5} textAnchor="end">
                      {num(v)}
                    </text>
                  </g>
                ))}
                {marcasX.map((v) => (
                  <text key={`x${v}`} className="g-eje" x={x(v)} y={alto - 26} textAnchor="middle">
                    {num(v)}
                  </text>
                ))}
                <text className="g-eje-titulo" x={m.izquierda + areaAncho / 2} y={alto - 4} textAnchor="middle">
                  {ejeX} →
                </text>
                <text className="g-eje-titulo" x={14} y={m.arriba + areaAlto / 2} textAnchor="middle" transform={`rotate(-90 14 ${m.arriba + areaAlto / 2})`}>
                  {ejeY} →
                </text>
                {orden.map(({ p, i }) => (
                  <g
                    key={p.etiqueta}
                    className={`g-burbuja${activo !== null && activo !== i ? ' atenuado' : ''}`}
                    style={{ transitionDelay: `${i * 80}ms` }}
                    onPointerEnter={() => setActivo(i)}
                    onPointerLeave={() => setActivo(null)}
                  >
                    <circle cx={x(p.x)} cy={y(p.y)} r={r(p.z)} fill={color} />
                    <circle cx={x(p.x)} cy={y(p.y)} r={r(p.z)} fill="url(#g-burbuja-luz)" />
                    <text className="g-burbuja-texto" x={x(p.x)} y={y(p.y) + 4.5} textAnchor="middle">
                      {p.etiqueta.split(' ')[0]}
                    </text>
                  </g>
                ))}
              </svg>
            ) : (
              <div style={{ height: alto }} />
            )}
            {activo !== null ? (
              <div className="g-tooltip" style={{ left: x(puntos[activo].x), top: y(puntos[activo].y) - r(puntos[activo].z) - 6 }}>
                <strong>{puntos[activo].etiqueta}</strong>
                <span>
                  {num(puntos[activo].x)} {ejeX.toLowerCase()}
                </span>
                <span>
                  {num(puntos[activo].y)} {ejeY.toLowerCase()}
                </span>
                <small>
                  {num(puntos[activo].z)} {ejeZ.toLowerCase()}
                </small>
              </div>
            ) : null}
          </div>
        </>
      )}
    </Tarjeta>
  );
}

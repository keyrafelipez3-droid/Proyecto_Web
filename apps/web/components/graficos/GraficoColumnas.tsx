'use client';

import { useState } from 'react';
import { num } from '@/lib/formato';
import { Tarjeta } from './Tarjeta';
import { escala, useAncho, useVisto } from './util';

export interface Serie {
  nombre: string;
  color: string;
  valores: number[];
}

/* Columnas agrupadas con las puntas redondeadas: compara dos o tres cosas mes a mes */
export function GraficoColumnas({ titulo, ayuda, categorias, series, unidad = '' }: { titulo: string; ayuda?: string; categorias: string[]; series: Serie[]; unidad?: string }) {
  const [ref, ancho] = useAncho<HTMLDivElement>();
  const visto = useVisto(ref);
  const [activo, setActivo] = useState<number | null>(null);
  const max = Math.max(0, ...series.flatMap((s) => s.valores));
  const { tope, paso } = escala(max);
  const alto = 240;
  const m = { arriba: 14, derecha: 8, abajo: 32, izquierda: 40 };
  const areaAncho = Math.max(0, ancho - m.izquierda - m.derecha);
  const areaAlto = alto - m.arriba - m.abajo;
  const grupo = categorias.length ? areaAncho / categorias.length : 0;
  const barra = Math.min(26, (grupo * 0.62) / Math.max(1, series.length));
  const y = (v: number) => m.arriba + areaAlto - (v / tope) * areaAlto;
  const marcas = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso);
  const base = m.arriba + areaAlto;

  /* Rectángulo con solo las esquinas de arriba redondeadas */
  const columna = (x: number, h: number) => {
    const r = Math.min(barra / 2, h);
    const t = base - h;
    return `M${x},${base}V${t + r}Q${x},${t} ${x + r},${t}H${x + barra - r}Q${x + barra},${t} ${x + barra},${t + r}V${base}Z`;
  };

  return (
    <Tarjeta
      titulo={titulo}
      ayuda={ayuda}
      accion={
        <ul className="g-series">
          {series.map((s) => (
            <li key={s.nombre}>
              <span className="g-leyenda-punto" style={{ background: s.color }} aria-hidden />
              {s.nombre}
            </li>
          ))}
        </ul>
      }
    >
      {(idTitulo) => (
        <>
          <table className="sr-only" aria-labelledby={idTitulo}>
            <thead>
              <tr>
                <th>Mes</th>
                {series.map((s) => (
                  <th key={s.nombre}>{s.nombre}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categorias.map((c, i) => (
                <tr key={c}>
                  <th scope="row">{c}</th>
                  {series.map((s) => (
                    <td key={s.nombre}>{num(s.valores[i] ?? 0)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="g-lienzo" ref={ref} aria-hidden>
            {ancho > 0 ? (
              <svg width={ancho} height={alto} className={visto ? 'visto' : undefined}>
                {marcas.map((v) => (
                  <g key={v}>
                    <line className="g-rejilla" x1={m.izquierda} x2={ancho - m.derecha} y1={y(v)} y2={y(v)} />
                    <text className="g-eje" x={m.izquierda - 8} y={y(v) + 5} textAnchor="end">
                      {num(v)}
                    </text>
                  </g>
                ))}
                {categorias.map((c, i) => {
                  const x0 = m.izquierda + i * grupo + (grupo - barra * series.length - 4 * (series.length - 1)) / 2;
                  return (
                    <g key={c} onPointerEnter={() => setActivo(i)} onPointerLeave={() => setActivo(null)}>
                      <rect className={`g-columna-zona${activo === i ? ' activo' : ''}`} x={m.izquierda + i * grupo + 4} y={m.arriba} width={grupo - 8} height={areaAlto} rx={12} />
                      {series.map((s, j) => {
                        const h = Math.max(0, base - y(s.valores[i] ?? 0));
                        return (
                          <path
                            key={s.nombre}
                            className="g-columna"
                            d={columna(x0 + j * (barra + 4), h)}
                            fill={s.color}
                            style={{ transitionDelay: `${i * 70 + j * 40}ms` }}
                          />
                        );
                      })}
                      <text className={`g-eje g-mes${activo === i ? ' activo' : ''}`} x={m.izquierda + i * grupo + grupo / 2} y={alto - 8} textAnchor="middle">
                        {c}
                      </text>
                    </g>
                  );
                })}
              </svg>
            ) : (
              <div style={{ height: alto }} />
            )}
            {activo !== null ? (
              <div className="g-tooltip" style={{ left: m.izquierda + activo * grupo + grupo / 2, top: Math.min(...series.map((s) => y(s.valores[activo] ?? 0))) - 10 }}>
                <strong>{categorias[activo]}</strong>
                {series.map((s) => (
                  <span key={s.nombre}>
                    {s.nombre}: {num(s.valores[activo] ?? 0)} {unidad}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </>
      )}
    </Tarjeta>
  );
}

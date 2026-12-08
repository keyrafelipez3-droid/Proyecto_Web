'use client';

import { useState } from 'react';
import { num } from '@/lib/formato';
import { Tarjeta } from './Tarjeta';
import { escala, useAncho, useVisto } from './util';

/* Histograma con su curva: cómo se reparten los tamaños (por ejemplo, cuántos kg trae cada donación) */
export function GraficoHistograma({ titulo, ayuda, valores, unidad = '', color = 'var(--corazon)' }: { titulo: string; ayuda?: string; valores: number[]; unidad?: string; color?: string }) {
  const [ref, ancho] = useAncho<HTMLDivElement>();
  const visto = useVisto(ref);
  const [activo, setActivo] = useState<number | null>(null);
  const orden = [...valores].sort((a, b) => a - b);
  const n = orden.length;
  const mediana = n ? (n % 2 ? orden[(n - 1) / 2] : (orden[n / 2 - 1] + orden[n / 2]) / 2) : 0;
  // Recortamos el 5 % más alto para que un solo donativo gigante no aplaste el gráfico
  const techo = n ? orden[Math.min(n - 1, Math.floor(n * 0.95))] : 0;
  const ex = escala(techo || 1, 5);
  const cubetas = Math.max(4, Math.min(10, Math.round(ex.tope / ex.paso) * 2));
  const anchoC = ex.tope / cubetas;
  const cuentas = Array(cubetas).fill(0);
  let fuera = 0;
  for (const v of orden) {
    if (v >= ex.tope) {
      fuera += 1;
      cuentas[cubetas - 1] += 1;
    } else cuentas[Math.floor(v / anchoC)] += 1;
  }
  const maxC = Math.max(1, ...cuentas);
  const ey = escala(maxC, 3);
  const alto = 250;
  const m = { arriba: 18, derecha: 12, abajo: 42, izquierda: 40 };
  const areaAncho = Math.max(0, ancho - m.izquierda - m.derecha);
  const areaAlto = alto - m.arriba - m.abajo;
  const x = (v: number) => m.izquierda + (v / ex.tope) * areaAncho;
  const y = (v: number) => m.arriba + areaAlto - (v / ey.tope) * areaAlto;
  const base = m.arriba + areaAlto;
  // Curva de densidad (kernel gaussiano) escalada a la altura de las columnas
  const h = Math.max(anchoC * 0.8, 1.06 * (n > 1 ? Math.sqrt(orden.reduce((s, v) => s + (v - mediana) ** 2, 0) / n) : 1) * n ** -0.2);
  const pasos = 60;
  const dens = Array.from({ length: pasos + 1 }, (_, i) => {
    const t = (i / pasos) * ex.tope;
    const d = orden.reduce((s, v) => s + Math.exp(-0.5 * ((t - Math.min(v, ex.tope)) / h) ** 2), 0) / (n * h * Math.sqrt(2 * Math.PI));
    return [t, d * n * anchoC] as const;
  });
  const curva = dens.map(([t, d], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(d).toFixed(1)}`).join('');
  const marcasY = Array.from({ length: Math.round(ey.tope / ey.paso) + 1 }, (_, i) => i * ey.paso);
  const marcasX = Array.from({ length: Math.round(ex.tope / ex.paso) + 1 }, (_, i) => i * ex.paso);

  return (
    <Tarjeta titulo={titulo} ayuda={ayuda}>
      {(idTitulo) =>
        n === 0 ? (
          <p className="g-vacio">Aún no hay donaciones recibidas para ver su reparto.</p>
        ) : (
          <>
            <table className="sr-only" aria-labelledby={idTitulo}>
              <tbody>
                {cuentas.map((c, i) => (
                  <tr key={i}>
                    <th scope="row">
                      De {num(i * anchoC)} a {num((i + 1) * anchoC)} {unidad}
                    </th>
                    <td>{c} donación(es)</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="g-lienzo" ref={ref} aria-hidden>
              {ancho > 0 ? (
                <svg width={ancho} height={alto} className={visto ? 'visto' : undefined}>
                  {marcasY.map((v) => (
                    <g key={v}>
                      <line className="g-rejilla" x1={m.izquierda} x2={ancho - m.derecha} y1={y(v)} y2={y(v)} />
                      <text className="g-eje" x={m.izquierda - 8} y={y(v) + 5} textAnchor="end">
                        {num(v)}
                      </text>
                    </g>
                  ))}
                  {cuentas.map((c, i) => {
                    const x0 = x(i * anchoC) + 2;
                    const w = Math.max(1, x((i + 1) * anchoC) - x(i * anchoC) - 4);
                    const hh = base - y(c);
                    const r = Math.min(8, w / 2, hh);
                    return (
                      <g key={i} onPointerEnter={() => setActivo(i)} onPointerLeave={() => setActivo(null)}>
                        <rect x={x0 - 2} y={m.arriba} width={w + 4} height={areaAlto} className={`g-columna-zona${activo === i ? ' activo' : ''}`} />
                        <path
                          className="g-columna"
                          d={`M${x0},${base}V${base - hh + r}Q${x0},${base - hh} ${x0 + r},${base - hh}H${x0 + w - r}Q${x0 + w},${base - hh} ${x0 + w},${base - hh + r}V${base}Z`}
                          fill={color}
                          fillOpacity={0.78}
                          style={{ transitionDelay: `${i * 45}ms` }}
                        />
                      </g>
                    );
                  })}
                  <path className="g-densidad" d={curva} />
                  <line className="g-mediana" x1={x(Math.min(mediana, ex.tope))} x2={x(Math.min(mediana, ex.tope))} y1={m.arriba} y2={base} />
                  <text
                    className="g-promedio-texto"
                    x={x(Math.min(mediana, ex.tope)) + (x(Math.min(mediana, ex.tope)) + 250 > ancho ? -6 : 6)}
                    y={m.arriba + 12}
                    textAnchor={x(Math.min(mediana, ex.tope)) + 250 > ancho ? 'end' : 'start'}
                  >
                    {ancho < 480 ? `mitad: hasta ${num(mediana)} ${unidad}` : `mitad de las donaciones: hasta ${num(mediana)} ${unidad}`}
                  </text>
                  {marcasX.map((v, i) => (
                    <text key={v} className="g-eje" x={x(v)} y={alto - 22} textAnchor="middle">
                      {i === marcasX.length - 1 && fuera ? `${num(v)}+` : num(v)}
                    </text>
                  ))}
                  <text className="g-eje-titulo" x={m.izquierda + areaAncho / 2} y={alto - 2} textAnchor="middle">
                    {unidad} por donación →
                  </text>
                </svg>
              ) : (
                <div style={{ height: alto }} />
              )}
              {activo !== null ? (
                <div className="g-tooltip" style={{ left: x((activo + 0.5) * anchoC), top: y(cuentas[activo]) - 8 }}>
                  <strong>
                    {num(activo * anchoC)}–{num((activo + 1) * anchoC)} {unidad}
                    {activo === cubetas - 1 && fuera ? ' o más' : ''}
                  </strong>
                  <span>{cuentas[activo]} donación(es)</span>
                </div>
              ) : null}
            </div>
          </>
        )
      }
    </Tarjeta>
  );
}

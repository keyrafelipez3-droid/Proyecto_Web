'use client';

import { useId, useRef, useState } from 'react';
import { num } from '@/lib/formato';
import { useVisto } from './util';
import './graficos.css';

export interface Parte {
  etiqueta: string;
  valor: number;
}

interface Props {
  titulo: string;
  datos: Parte[];
  unidad?: string;
  /** Cuántas partes se muestran antes de agrupar el resto en "Otros" */
  maximo?: number;
  vacio?: string;
}

/* Paleta Jucumari: se distinguen bien entre sí y también en escala de grises */
const COLORES = ['#c02126', '#f39900', '#3f8f3f', '#5a3b28', '#2f6db5', '#b9a99a'];

export function GraficoDona({ titulo, datos, unidad = '', maximo = 5, vacio = 'Todavía no hay datos para mostrar.' }: Props) {
  const id = useId();
  const caja = useRef<HTMLDivElement>(null);
  const visto = useVisto(caja);
  const [activo, setActivo] = useState<number | null>(null);

  const ordenados = [...datos].filter((d) => d.valor > 0).sort((a, b) => b.valor - a.valor);
  const partes = ordenados.length > maximo
    ? [...ordenados.slice(0, maximo - 1), { etiqueta: `Otros (${ordenados.length - maximo + 1})`, valor: ordenados.slice(maximo - 1).reduce((s, d) => s + d.valor, 0) }]
    : ordenados;
  const total = partes.reduce((s, d) => s + d.valor, 0);
  const pct = (v: number) => (total ? (v / total) * 100 : 0);
  const textoPct = (v: number) => `${pct(v).toLocaleString('es-BO', { maximumFractionDigits: pct(v) < 10 ? 1 : 0 })} %`;

  const R = 80;
  const C = 2 * Math.PI * R;
  const hueco = partes.length > 1 ? 3 : 0;
  let acumulado = 0;
  const enfoque = activo !== null ? partes[activo] : null;

  return (
    <section className="panel g-tarjeta" aria-labelledby={`${id}-t`}>
      <header className="g-cabecera">
        <h2 id={`${id}-t`}>{titulo}</h2>
      </header>
      {total === 0 ? (
        <p className="g-vacio">{vacio}</p>
      ) : (
        <div className="g-dona" ref={caja}>
          <div className="g-dona-figura">
            <svg viewBox="0 0 200 200" className={visto ? 'visto' : undefined} aria-hidden>
              <circle cx="100" cy="100" r={R} className="g-dona-fondo" />
              {partes.map((p, i) => {
                const largo = Math.max(0, (p.valor / total) * C - hueco);
                const inicio = acumulado;
                acumulado += (p.valor / total) * C;
                return (
                  <circle
                    key={p.etiqueta}
                    cx="100"
                    cy="100"
                    r={R}
                    className={`g-dona-arco${activo !== null && activo !== i ? ' atenuado' : ''}${activo === i ? ' activo' : ''}`}
                    stroke={COLORES[i % COLORES.length]}
                    strokeDasharray={`${visto ? largo : 0} ${C}`}
                    strokeDashoffset={-inicio}
                    style={{ transitionDelay: `${i * 90}ms` }}
                    onPointerEnter={() => setActivo(i)}
                    onPointerLeave={() => setActivo(null)}
                  />
                );
              })}
            </svg>
            <div className="g-dona-centro" aria-hidden>
              <strong>{num(enfoque ? enfoque.valor : total)}</strong>
              <span>{enfoque ? `${unidad} · ${textoPct(enfoque.valor)}` : `${unidad} en total`}</span>
            </div>
          </div>
          <ol className="g-leyenda">
            {partes.map((p, i) => (
              <li
                key={p.etiqueta}
                className={activo === i ? 'activo' : undefined}
                onPointerEnter={() => setActivo(i)}
                onPointerLeave={() => setActivo(null)}
              >
                <span className="g-leyenda-punto" style={{ background: COLORES[i % COLORES.length] }} aria-hidden />
                <span className="g-leyenda-nombre">{p.etiqueta}</span>
                <span className="g-leyenda-valor">
                  {num(p.valor)} {unidad}
                </span>
                <span className="g-leyenda-pct">{textoPct(p.valor)}</span>
                <span className="g-leyenda-barra" aria-hidden>
                  <span style={{ width: visto ? `${pct(p.valor)}%` : 0, background: COLORES[i % COLORES.length], transitionDelay: `${200 + i * 90}ms` }} />
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

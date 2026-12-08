'use client';

import { useRef, useState } from 'react';
import { num } from '@/lib/formato';
import { Tarjeta } from './Tarjeta';
import { COLORES, useVisto } from './util';

export interface Parte {
  etiqueta: string;
  valor: number;
}

/* Agrupa lo más chico en "Otros" para que la figura se pueda leer */
export function agrupar(datos: Parte[], maximo: number) {
  const o = [...datos].filter((d) => d.valor > 0).sort((a, b) => b.valor - a.valor);
  if (o.length <= maximo) return o;
  const resto = o.slice(maximo - 1);
  return [...o.slice(0, maximo - 1), { etiqueta: `Otros (${resto.length})`, valor: resto.reduce((s, d) => s + d.valor, 0) }];
}

const textoPct = (v: number, total: number) => {
  const p = total ? (v / total) * 100 : 0;
  return `${p.toLocaleString('es-BO', { maximumFractionDigits: p < 10 ? 1 : 0 })} %`;
};

/* Dona o pastel con su leyenda. El pastel no lleva hueco ni total al centro. */
export function Dona({ datos, unidad = '', maximo = 5, pastel = false }: { datos: Parte[]; unidad?: string; maximo?: number; pastel?: boolean }) {
  const caja = useRef<HTMLDivElement>(null);
  const visto = useVisto(caja);
  const [activo, setActivo] = useState<number | null>(null);
  const partes = agrupar(datos, maximo);
  const total = partes.reduce((s, d) => s + d.valor, 0);
  const R = pastel ? 45 : 80;
  const grosor = pastel ? 90 : 26;
  const C = 2 * Math.PI * R;
  const hueco = partes.length > 1 ? (pastel ? 0.6 : 3) : 0;
  let acumulado = 0;
  const enfoque = activo !== null ? partes[activo] : null;

  return (
    <div className={`g-dona${pastel ? ' pastel' : ''}`} ref={caja}>
      <div className="g-dona-figura">
        <svg viewBox="0 0 200 200" className={visto ? 'visto' : undefined} aria-hidden>
          {!pastel ? <circle cx="100" cy="100" r={R} className="g-dona-fondo" /> : null}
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
                style={{ transitionDelay: `${i * 90}ms`, strokeWidth: pastel ? grosor : activo === i ? grosor + 6 : grosor }}
                onPointerEnter={() => setActivo(i)}
                onPointerLeave={() => setActivo(null)}
              />
            );
          })}
        </svg>
        {!pastel ? (
          <div className="g-dona-centro" aria-hidden>
            <strong>{num(enfoque ? enfoque.valor : total)}</strong>
            <span>{enfoque ? `${unidad} · ${textoPct(enfoque.valor, total)}` : `${unidad} en total`}</span>
          </div>
        ) : null}
      </div>
      <ol className="g-leyenda">
        {partes.map((p, i) => (
          <li key={p.etiqueta} className={activo === i ? 'activo' : undefined} onPointerEnter={() => setActivo(i)} onPointerLeave={() => setActivo(null)}>
            <span className="g-leyenda-punto" style={{ background: COLORES[i % COLORES.length] }} aria-hidden />
            <span className="g-leyenda-nombre">{p.etiqueta}</span>
            <span className="g-leyenda-valor">
              {num(p.valor)} {unidad}
            </span>
            <span className="g-leyenda-pct">{textoPct(p.valor, total)}</span>
            <span className="g-leyenda-barra" aria-hidden>
              <span style={{ width: visto ? `${total ? (p.valor / total) * 100 : 0}%` : 0, background: COLORES[i % COLORES.length], transitionDelay: `${200 + i * 90}ms` }} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function GraficoDona({ titulo, datos, unidad = '', maximo = 5, vacio = 'Todavía no hay datos para mostrar.' }: { titulo: string; datos: Parte[]; unidad?: string; maximo?: number; vacio?: string }) {
  const hay = datos.some((d) => d.valor > 0);
  return <Tarjeta titulo={titulo}>{() => (hay ? <Dona datos={datos} unidad={unidad} maximo={maximo} /> : <p className="g-vacio">{vacio}</p>)}</Tarjeta>;
}

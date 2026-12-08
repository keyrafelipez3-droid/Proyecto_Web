'use client';

import { useRef, useState } from 'react';
import { num } from '@/lib/formato';
import { Tarjeta } from './Tarjeta';
import { pctTexto, useVisto } from './util';

export interface Anillo {
  etiqueta: string;
  valor: number;
  meta: number;
  unidad?: string;
  color: string;
}

/* Anillos de avance: cada anillo se llena hasta su meta (el 100 %) */
export function GraficoAnillos({ titulo, ayuda, anillos, textoMeta = 'de la meta' }: { titulo: string; ayuda?: string; anillos: Anillo[]; textoMeta?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const visto = useVisto(caja);
  const [activo, setActivo] = useState<number | null>(null);
  const radios = [84, 64, 44, 24].slice(0, anillos.length);
  const pct = (a: Anillo) => (a.meta > 0 ? (a.valor / a.meta) * 100 : 0);

  return (
    <Tarjeta titulo={titulo} ayuda={ayuda}>
      {() => (
        <div className="g-anillos" ref={caja}>
          <div className="g-anillos-figura">
            <svg viewBox="0 0 200 200" className={visto ? 'visto' : undefined} aria-hidden>
              {anillos.map((a, i) => {
                const r = radios[i];
                const c = 2 * Math.PI * r;
                const p = Math.min(100, pct(a));
                return (
                  <g key={a.etiqueta} className={activo !== null && activo !== i ? 'atenuado' : undefined}>
                    <circle className="g-anillo-pista" cx="100" cy="100" r={r} />
                    <circle
                      className="g-anillo"
                      cx="100"
                      cy="100"
                      r={r}
                      stroke={a.color}
                      strokeDasharray={`${visto ? (p / 100) * c : 0} ${c}`}
                      style={{ transitionDelay: `${i * 140}ms` }}
                      onPointerEnter={() => setActivo(i)}
                      onPointerLeave={() => setActivo(null)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
          <ul className="g-anillos-leyenda">
            {anillos.map((a, i) => (
              <li key={a.etiqueta} className={activo === i ? 'activo' : undefined} onPointerEnter={() => setActivo(i)} onPointerLeave={() => setActivo(null)}>
                <span className="g-leyenda-punto" style={{ background: a.color }} aria-hidden />
                <span>
                  <strong>{a.etiqueta}</strong>
                  <small>
                    {num(Math.round(a.valor))} de {num(Math.round(a.meta))} {a.unidad ?? ''}
                  </small>
                </span>
                <span className="g-anillos-pct">{pctTexto(Math.round(pct(a)))}</span>
                <span className="sr-only">{textoMeta}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Tarjeta>
  );
}

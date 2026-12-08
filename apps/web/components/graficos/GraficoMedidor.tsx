'use client';

import { useRef } from 'react';
import { Tarjeta } from './Tarjeta';
import { pctTexto, useVisto } from './util';

export interface Medida {
  etiqueta: string;
  /** Porcentaje de 0 a 100 */
  valor: number;
  detalle: string;
  /** "alto-bueno": verde cuando está alto. "alto-atencion": naranja cuando está alto. */
  lectura?: 'alto-bueno' | 'alto-atencion';
}

const color = (m: Medida) => {
  const v = m.valor;
  if (m.lectura === 'alto-atencion') return v >= 85 ? 'var(--corazon)' : v >= 60 ? 'var(--naranja-oso)' : 'var(--hoja)';
  return v >= 70 ? 'var(--hoja)' : v >= 40 ? 'var(--naranja-oso)' : 'var(--corazon)';
};

/* Medidor de media luna, como el de un tablero de auto: se lee de un vistazo si vamos bien */
export function GraficoMedidor({ titulo, ayuda, medidas }: { titulo: string; ayuda?: string; medidas: Medida[] }) {
  const caja = useRef<HTMLDivElement>(null);
  const visto = useVisto(caja);
  return (
    <Tarjeta titulo={titulo} ayuda={ayuda}>
      {() => (
        <div className="g-medidores" ref={caja}>
          {medidas.map((m, i) => {
            const v = Math.max(0, Math.min(100, m.valor));
            return (
              <figure key={m.etiqueta} className="g-medidor">
                <svg viewBox="0 0 240 150" className={visto ? 'visto' : undefined} role="img" aria-label={`${m.etiqueta}: ${pctTexto(m.valor)}. ${m.detalle}`}>
                  <path className="g-medidor-pista" d="M28 122 A92 92 0 0 1 212 122" />
                  <path className="g-medidor-brillo" d="M28 122 A92 92 0 0 1 212 122" />
                  <path
                    className="g-medidor-arco"
                    d="M28 122 A92 92 0 0 1 212 122"
                    pathLength={100}
                    stroke={color(m)}
                    strokeDasharray={`${visto ? v : 0} 100`}
                    style={{ transitionDelay: `${i * 120}ms` }}
                  />
                  {[0, 25, 50, 75, 100].map((t) => {
                    const a = Math.PI - (t / 100) * Math.PI;
                    return (
                      <line
                        key={t}
                        className="g-medidor-marca"
                        x1={120 + Math.cos(a) * 70}
                        y1={122 - Math.sin(a) * 70}
                        x2={120 + Math.cos(a) * 62}
                        y2={122 - Math.sin(a) * 62}
                      />
                    );
                  })}
                  <g className="g-medidor-aguja" style={{ transform: `rotate(${visto ? -90 + v * 1.8 : -90}deg)`, transitionDelay: `${i * 120}ms` }}>
                    <path d="M117 122 L120 58 L123 122 Z" />
                  </g>
                  <circle className="g-medidor-eje" cx="120" cy="122" r="11" />
                  <circle className="g-medidor-eje-luz" cx="120" cy="122" r="4" />
                  <text className="g-medidor-ext" x="28" y="143" textAnchor="middle">0</text>
                  <text className="g-medidor-ext" x="212" y="143" textAnchor="middle">100</text>
                </svg>
                <figcaption>
                  <strong style={{ color: color(m) }}>{pctTexto(Math.round(m.valor))}</strong>
                  <span className="g-medidor-nombre">{m.etiqueta}</span>
                  <small>{m.detalle}</small>
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}
    </Tarjeta>
  );
}

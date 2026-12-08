'use client';

import { useRef, useState } from 'react';
import { num } from '@/lib/formato';
import { Tarjeta } from './Tarjeta';
import { useVisto } from './util';

interface Nodo {
  nombre: string;
  valor: number;
}

const corto = (t: string, n = 24) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

/* Red de la ayuda: quién dona (izquierda) pasa por el Banco (centro) y llega a quién recibe (derecha) */
export function GraficoRed({ titulo, ayuda, donantes, beneficiarios }: { titulo: string; ayuda?: string; donantes: Nodo[]; beneficiarios: Nodo[] }) {
  const caja = useRef<HTMLDivElement>(null);
  const visto = useVisto(caja);
  const [activo, setActivo] = useState<string | null>(null);
  const W = 940;
  const H = 360;
  const cx = W / 2;
  const cy = H / 2;
  const maxD = Math.max(1, ...donantes.map((d) => d.valor));
  const maxB = Math.max(1, ...beneficiarios.map((b) => b.valor));
  const lado = (lista: Nodo[], izquierda: boolean, max: number) =>
    lista.map((n, i) => {
      const t = lista.length === 1 ? 0.5 : i / (lista.length - 1);
      const ang = (-55 + t * 110) * (Math.PI / 180);
      const x = cx + (izquierda ? -1 : 1) * Math.cos(ang) * 250;
      const y = cy + Math.sin(ang) * 150;
      return { ...n, x, y, r: 9 + Math.sqrt(n.valor / max) * 15, grosor: 2 + (n.valor / max) * 12, clave: `${izquierda ? 'd' : 'b'}${i}` };
    });
  const izq = lado(donantes, true, maxD);
  const der = lado(beneficiarios, false, maxB);
  const enlace = (x: number, y: number) => {
    const mx = (x + cx) / 2;
    return `M${x},${y} C${mx},${y} ${mx},${cy} ${cx},${cy}`;
  };

  return (
    <Tarjeta
      titulo={titulo}
      ayuda={ayuda}
      accion={
        <ul className="g-series">
          <li>
            <span className="g-leyenda-punto" style={{ background: 'var(--naranja-oso)' }} aria-hidden /> Donantes (kg)
          </li>
          <li>
            <span className="g-leyenda-punto" style={{ background: 'var(--hoja)' }} aria-hidden /> Beneficiarios (personas)
          </li>
        </ul>
      }
    >
      {(idTitulo) =>
        donantes.length + beneficiarios.length === 0 ? (
          <p className="g-vacio">En los últimos 90 días todavía no hay donaciones ni entregas para unir.</p>
        ) : (
          <div className="g-red" ref={caja}>
            <table className="sr-only" aria-labelledby={idTitulo}>
              <tbody>
                {donantes.map((d) => (
                  <tr key={`d${d.nombre}`}>
                    <th scope="row">Donante: {d.nombre}</th>
                    <td>{num(d.valor)} kg</td>
                  </tr>
                ))}
                {beneficiarios.map((b) => (
                  <tr key={`b${b.nombre}`}>
                    <th scope="row">Beneficiario: {b.nombre}</th>
                    <td>{num(b.valor)} personas</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <svg viewBox={`0 0 ${W} ${H}`} className={visto ? 'visto' : undefined} aria-hidden>
              {[...izq.map((n) => ({ n, c: 'var(--naranja-oso)' })), ...der.map((n) => ({ n, c: 'var(--hoja)' }))].map(({ n, c }, i) => (
                <path
                  key={n.clave}
                  d={enlace(n.x, n.y)}
                  className={`g-red-enlace${activo && activo !== n.clave ? ' atenuado' : ''}`}
                  stroke={c}
                  strokeWidth={n.grosor}
                  pathLength={100}
                  style={{ transitionDelay: `${i * 70}ms` }}
                />
              ))}
              {[...izq.map((n) => ({ n, c: 'var(--naranja-oso)' })), ...der.map((n) => ({ n, c: 'var(--hoja)' }))].map(({ n, c }) => (
                <path key={`f${n.clave}`} d={enlace(n.x, n.y)} className={`g-red-flujo${n.clave.startsWith('b') ? ' sale' : ''}`} pathLength={100} />
              ))}
              {[...izq, ...der].map((n, i) => {
                const izquierda = n.clave.startsWith('d');
                return (
                  <g
                    key={`n${n.clave}`}
                    className={`g-red-nodo${activo && activo !== n.clave ? ' atenuado' : ''}`}
                    style={{ transitionDelay: `${300 + i * 60}ms` }}
                    onPointerEnter={() => setActivo(n.clave)}
                    onPointerLeave={() => setActivo(null)}
                  >
                    <circle cx={n.x} cy={n.y} r={n.r} className="g-red-bola" fill={izquierda ? 'var(--naranja-oso)' : 'var(--hoja)'} />
                    <circle cx={n.x - n.r * 0.3} cy={n.y - n.r * 0.35} r={n.r * 0.35} fill="#fff" opacity="0.35" />
                    <text x={n.x + (izquierda ? -n.r - 8 : n.r + 8)} y={n.y - 2} textAnchor={izquierda ? 'end' : 'start'} className="g-red-nombre">
                      {corto(n.nombre)}
                    </text>
                    <text x={n.x + (izquierda ? -n.r - 8 : n.r + 8)} y={n.y + 14} textAnchor={izquierda ? 'end' : 'start'} className="g-red-valor">
                      {num(n.valor)} {izquierda ? 'kg' : 'personas'}
                    </text>
                  </g>
                );
              })}
              <g className="g-red-centro">
                <circle cx={cx} cy={cy} r={44} className="g-red-centro-aro" />
                <image href="/marca/jucumari-icono.svg" x={cx - 28} y={cy - 30} width={56} height={56} />
                <text x={cx} y={cy + 66} textAnchor="middle" className="g-red-nombre">
                  Banco de Alimentos
                </text>
              </g>
            </svg>
          </div>
        )
      }
    </Tarjeta>
  );
}

'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { num } from '@/lib/formato';
import { useAncho, useVisto } from './util';
import './graficos.css';

export interface Punto {
  etiqueta: string;
  valor: number;
  detalle?: string;
}

interface Props {
  titulo: string;
  datos: Punto[];
  color: 'rojo' | 'verde' | 'naranja';
  unidad?: string;
  vacio?: string;
  /** Texto bajo el total, por ejemplo "en los últimos 6 meses" */
  periodo?: string;
}

function escala(max: number) {
  if (max <= 0) return { tope: 4, paso: 1 };
  const bruto = max / 3;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= bruto) ?? bruto;
  return { tope: paso * Math.ceil((max * 1.08) / paso), paso };
}

/* Curva suave que no se pasa de los datos (monótona), para no inventar picos */
function curva(p: [number, number][]) {
  if (p.length < 2) return p.length ? `M${p[0][0]},${p[0][1]}` : '';
  const n = p.length;
  const d: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i];
    const b = m[i + 1] / d[i];
    const h = a * a + b * b;
    if (h > 9) {
      const t = 3 / Math.sqrt(h);
      m[i] = t * a * d[i];
      m[i + 1] = t * b * d[i];
    }
  }
  let ruta = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (p[i + 1][0] - p[i][0]) / 3;
    ruta += `C${p[i][0] + dx},${p[i][1] + m[i] * dx} ${p[i + 1][0] - dx},${p[i + 1][1] - m[i + 1] * dx} ${p[i + 1][0]},${p[i + 1][1]}`;
  }
  return ruta;
}

export function GraficoArea({ titulo, datos, color, unidad = '', vacio = 'Todavía no hay datos para mostrar.', periodo }: Props) {
  const [ref, ancho] = useAncho<HTMLDivElement>();
  const visto = useVisto(ref);
  const id = useId();
  const linea = useRef<SVGPathElement>(null);
  const [largo, setLargo] = useState(0);
  const [activo, setActivo] = useState<number | null>(null);

  const total = datos.reduce((s, d) => s + d.valor, 0);
  const max = Math.max(0, ...datos.map((d) => d.valor));
  const sinDatos = max === 0;
  const { tope, paso } = escala(max);
  const promedio = datos.length ? total / datos.length : 0;
  const ultimo = datos.at(-1)?.valor ?? 0;
  const anterior = datos.at(-2)?.valor ?? 0;
  const cambio = anterior > 0 ? ((ultimo - anterior) / anterior) * 100 : null;
  const conUnidad = (v: number) => `${num(Math.round(v))}${unidad ? ` ${unidad}` : ''}`;

  const alto = 260;
  const m = { arriba: 18, derecha: 18, abajo: 34, izquierda: 52 };
  const areaAncho = Math.max(0, ancho - m.izquierda - m.derecha);
  const areaAlto = alto - m.arriba - m.abajo;
  const x = (i: number) => m.izquierda + (datos.length > 1 ? (i / (datos.length - 1)) * areaAncho : areaAncho / 2);
  const y = (v: number) => m.arriba + areaAlto - (v / tope) * areaAlto;
  const puntos = useMemo(() => datos.map((d, i) => [x(i), y(d.valor)] as [number, number]), [datos, ancho, tope]); // eslint-disable-line react-hooks/exhaustive-deps
  const ruta = curva(puntos);
  const relleno = puntos.length ? `${ruta}L${puntos.at(-1)![0]},${m.arriba + areaAlto}L${puntos[0][0]},${m.arriba + areaAlto}Z` : '';
  const marcas = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso);

  useEffect(() => {
    if (linea.current) setLargo(linea.current.getTotalLength());
  }, [ruta]);

  const mover = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const rel = (e.clientX - r.left) / Math.max(1, r.width);
    setActivo(Math.max(0, Math.min(datos.length - 1, Math.round(rel * (datos.length - 1)))));
  };

  return (
    <section className={`panel g-tarjeta ${color}`} aria-labelledby={`${id}-t`}>
      <header className="g-cabecera">
        <h2 id={`${id}-t`}>{titulo}</h2>
        {!sinDatos ? (
          <div className="g-kpi">
            <strong className="g-total">
              {num(total)}
              {unidad ? <small> {unidad}</small> : null}
            </strong>
            {periodo ? <span className="g-periodo">{periodo}</span> : null}
            {cambio !== null ? (
              <span className={`g-cambio ${cambio >= 0 ? 'sube' : 'baja'}`}>
                {cambio >= 0 ? <TrendingUp size={16} aria-hidden /> : <TrendingDown size={16} aria-hidden />}
                {cambio >= 0 ? '+' : '−'}
                {Math.abs(cambio).toLocaleString('es-BO', { maximumFractionDigits: 0 })} % que el mes anterior
              </span>
            ) : null}
          </div>
        ) : null}
      </header>

      <table className="sr-only">
        <caption>{titulo}</caption>
        <tbody>
          {datos.map((d) => (
            <tr key={d.etiqueta}>
              <th scope="row">{d.etiqueta}</th>
              <td>{conUnidad(d.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="g-lienzo" ref={ref} aria-hidden>
        {ancho > 0 && !sinDatos ? (
          <svg width={ancho} height={alto} className={visto ? 'visto' : undefined}>
            <defs>
              <linearGradient id={`${id}-a`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: 'var(--g-color)', stopOpacity: 0.32 }} />
                <stop offset="1" style={{ stopColor: 'var(--g-color)', stopOpacity: 0 }} />
              </linearGradient>
            </defs>
            {marcas.map((v) => (
              <g key={v}>
                <line className="g-rejilla" x1={m.izquierda} x2={ancho - m.derecha} y1={y(v)} y2={y(v)} />
                <text className="g-eje" x={m.izquierda - 10} y={y(v) + 5} textAnchor="end">
                  {num(v)}
                </text>
              </g>
            ))}
            <line className="g-promedio" x1={m.izquierda} x2={ancho - m.derecha} y1={y(promedio)} y2={y(promedio)} />
            <text className="g-promedio-texto" x={m.izquierda + 8} y={y(promedio) + (y(promedio) - m.arriba < 24 ? 18 : -8)}>
              promedio {conUnidad(promedio)}
            </text>
            <path className="g-area" d={relleno} fill={`url(#${id}-a)`} />
            <path
              ref={linea}
              className="g-linea"
              d={ruta}
              style={largo ? { strokeDasharray: largo, strokeDashoffset: visto ? 0 : largo } : undefined}
            />
            {datos.map((d, i) => (
              <g key={d.etiqueta}>
                <text className={`g-eje g-mes${activo === i ? ' activo' : ''}`} x={x(i)} y={alto - 10} textAnchor="middle">
                  {d.etiqueta}
                </text>
                <circle
                  className={`g-punto${activo === i ? ' activo' : ''}${i === datos.length - 1 ? ' ultimo' : ''}`}
                  cx={x(i)}
                  cy={y(d.valor)}
                  r={activo === i ? 7 : i === datos.length - 1 ? 6 : 4.5}
                  style={{ transitionDelay: visto ? `${500 + i * 60}ms` : '0ms' }}
                />
              </g>
            ))}
            {activo !== null ? <line className="g-guia" x1={x(activo)} x2={x(activo)} y1={m.arriba} y2={m.arriba + areaAlto} /> : null}
            <rect
              className="g-zona"
              x={m.izquierda - 12}
              y={0}
              width={areaAncho + 24}
              height={alto}
              onPointerMove={mover}
              onPointerLeave={() => setActivo(null)}
            />
          </svg>
        ) : (
          <div className="g-vacio" style={{ height: sinDatos ? 140 : alto }}>
            {sinDatos ? vacio : null}
          </div>
        )}
        {activo !== null && !sinDatos ? (
          <div className="g-tooltip" style={{ left: x(activo), top: y(datos[activo].valor) - 14 }}>
            <strong>{datos[activo].etiqueta}</strong>
            <span>{conUnidad(datos[activo].valor)}</span>
            {datos[activo].detalle ? <small>{datos[activo].detalle}</small> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

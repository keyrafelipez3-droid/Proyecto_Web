'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { num } from '@/lib/formato';

export interface Dato {
  etiqueta: string;
  valor: number;
  detalle?: string;
}

interface Props {
  titulo: string;
  resumen?: string;
  datos: Dato[];
  color: 'rojo' | 'verde' | 'naranja';
  unidad?: string;
  vacio?: string;
  horizontal?: boolean;
}

function escalaBonita(max: number) {
  if (max <= 0) return { tope: 4, paso: 1 };
  const bruto = max / 4;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= bruto) ?? bruto;
  return { tope: paso * Math.ceil(max / paso), paso };
}

function useAncho<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setAncho(Math.floor(e.contentRect.width)));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, ancho] as const;
}

const barraVertical = (x: number, y: number, w: number, h: number, r: number) => {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
};

const barraHorizontal = (x: number, y: number, w: number, h: number, r: number) => {
  const rr = Math.min(r, h / 2, w);
  return `M${x},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h - rr}Q${x + w},${y + h} ${x + w - rr},${y + h}H${x}Z`;
};

/* Las barras crecen desde la base la primera vez que el gráfico entra en pantalla */
function useVisto<T extends HTMLElement>(ref: React.RefObject<T | null>) {
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visto) return;
    const obs = new IntersectionObserver(([e]) => e.isIntersecting && setVisto(true), { threshold: 0.25 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, visto]);
  return visto;
}

export function GraficoBarras({ titulo, resumen, datos, color, unidad = '', vacio = 'Todavía no hay datos para mostrar.', horizontal = false }: Props) {
  const [ref, ancho] = useAncho<HTMLDivElement>();
  const visto = useVisto(ref);
  const [activo, setActivo] = useState<number | null>(null);
  const id = useId();
  const max = Math.max(0, ...datos.map((d) => d.valor));
  const { tope, paso } = escalaBonita(max);
  const sinDatos = max === 0;
  const conUnidad = (v: number) => `${num(v)}${unidad ? ` ${unidad}` : ''}`;
  const indiceMax = sinDatos ? -1 : datos.findIndex((d) => d.valor === max);

  const marcas = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => i * paso);
  const apilado = horizontal && ancho > 0 && ancho < 540;
  const anchoEtiqueta = horizontal ? (apilado ? 0 : Math.min(220, Math.max(90, ancho * 0.3))) : 44;
  const m = horizontal ? { arriba: 8, derecha: 64, abajo: 26, izquierda: apilado ? 4 : anchoEtiqueta } : { arriba: 28, derecha: 8, abajo: 32, izquierda: 48 };
  const filaAlto = apilado ? 58 : 44;
  const alto = horizontal ? m.arriba + m.abajo + datos.length * filaAlto : 300;
  const areaAncho = Math.max(0, ancho - m.izquierda - m.derecha);
  const areaAlto = alto - m.arriba - m.abajo;
  const banda = datos.length ? (horizontal ? areaAlto : areaAncho) / datos.length : 0;
  const grosor = Math.max(8, Math.min(horizontal ? 24 : 54, banda * 0.6));
  const escala = (v: number) => (v / tope) * (horizontal ? areaAncho : areaAlto);
  const corta = (t: string) => {
    const caben = Math.floor(((apilado ? ancho : anchoEtiqueta) - 10) / 7.6);
    return t.length > caben ? `${t.slice(0, Math.max(3, caben - 1))}…` : t;
  };

  const posTooltip = (i: number) => {
    const d = datos[i];
    if (horizontal) return { left: m.izquierda + Math.min(escala(d.valor), areaAncho - 60) + 8, top: m.arriba + i * banda + banda / 2 };
    return { left: m.izquierda + i * banda + banda / 2, top: m.arriba + areaAlto - escala(d.valor) - 8 };
  };

  return (
    <section className="panel grafico" aria-labelledby={`${id}-titulo`}>
      <div className="grafico-cabecera">
        <h2 id={`${id}-titulo`}>{titulo}</h2>
        {resumen ? <span className="grafico-resumen">{resumen}</span> : null}
      </div>
      <table className="sr-only">
        <caption>{titulo}</caption>
        <tbody>
          {datos.map((d) => (
            <tr key={d.etiqueta}>
              <th scope="row">{d.etiqueta}</th>
              <td>{conUnidad(d.valor)}</td>
              {d.detalle ? <td>{d.detalle}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
      <div className={`grafico-lienzo ${color}`} ref={ref} aria-hidden onMouseLeave={() => setActivo(null)}>
        {ancho > 0 ? (
          <svg width={ancho} height={alto} role="presentation" className={visto ? 'visto' : undefined}>
            <defs>
              <linearGradient id={`${id}-relleno`} x1="0" y1="0" x2={horizontal ? '1' : '0'} y2={horizontal ? '0' : '1'}>
                <stop offset="0" style={{ stopColor: 'var(--marca)', stopOpacity: horizontal ? 0.72 : 1 }} />
                <stop offset="1" style={{ stopColor: 'var(--marca)', stopOpacity: horizontal ? 1 : 0.7 }} />
              </linearGradient>
            </defs>
            {marcas.map((v) =>
              horizontal ? (
                <g key={v}>
                  <line className="grafico-rejilla" x1={m.izquierda + escala(v)} x2={m.izquierda + escala(v)} y1={m.arriba} y2={m.arriba + areaAlto} />
                  <text className="grafico-eje" x={m.izquierda + escala(v)} y={alto - 6} textAnchor="middle">
                    {num(v)}
                  </text>
                </g>
              ) : (
                <g key={v}>
                  <line className="grafico-rejilla" x1={m.izquierda} x2={ancho - m.derecha} y1={m.arriba + areaAlto - escala(v)} y2={m.arriba + areaAlto - escala(v)} />
                  <text className="grafico-eje" x={m.izquierda - 8} y={m.arriba + areaAlto - escala(v) + 4} textAnchor="end">
                    {num(v)}
                  </text>
                </g>
              ),
            )}
            {datos.map((d, i) => {
              const largo = escala(d.valor);
              const atenuado = activo !== null && activo !== i;
              if (horizontal) {
                const y = m.arriba + i * banda + (apilado ? banda - grosor - 6 : (banda - grosor) / 2);
                return (
                  <g key={d.etiqueta} onMouseEnter={() => setActivo(i)}>
                    <rect className="grafico-objetivo" x={0} y={m.arriba + i * banda} width={ancho} height={banda} />
                    <text
                      className="grafico-categoria"
                      x={apilado ? m.izquierda : m.izquierda - 10}
                      y={apilado ? y - 6 : y + grosor / 2 + 4}
                      textAnchor={apilado ? 'start' : 'end'}
                    >
                      {corta(d.etiqueta)}
                    </text>
                    {d.valor > 0 ? (
                      <path
                        className={`grafico-marca horizontal ${atenuado ? 'atenuada' : ''}`}
                        d={barraHorizontal(m.izquierda, y, largo, grosor, grosor / 2)}
                        fill={`url(#${id}-relleno)`}
                        style={{ transitionDelay: `${i * 70}ms` }}
                      />
                    ) : null}
                    <text className="grafico-valor" x={m.izquierda + largo + 8} y={y + grosor / 2 + 5} style={{ transitionDelay: `${300 + i * 70}ms` }}>
                      {num(d.valor)}
                    </text>
                  </g>
                );
              }
              const x = m.izquierda + i * banda + (banda - grosor) / 2;
              const y = m.arriba + areaAlto - largo;
              return (
                <g key={d.etiqueta} onMouseEnter={() => setActivo(i)}>
                  <rect className="grafico-objetivo" x={m.izquierda + i * banda} y={0} width={banda} height={alto} />
                  {d.valor > 0 ? (
                    <path
                      className={`grafico-marca vertical ${atenuado ? 'atenuada' : ''}`}
                      d={barraVertical(x, y, grosor, largo, Math.min(12, grosor / 2))}
                      fill={`url(#${id}-relleno)`}
                      style={{ transitionDelay: `${i * 70}ms` }}
                    />
                  ) : null}
                  {d.valor > 0 && (i === indiceMax || banda >= 64) && activo === null ? (
                    <text
                      className={`grafico-valor${i === indiceMax ? ' maximo' : ''}`}
                      x={x + grosor / 2}
                      y={y - 8}
                      textAnchor="middle"
                      style={{ transitionDelay: `${300 + i * 70}ms` }}
                    >
                      {num(d.valor)}
                    </text>
                  ) : null}
                  <text className="grafico-eje" x={m.izquierda + i * banda + banda / 2} y={alto - 10} textAnchor="middle">
                    {banda < 62 ? d.etiqueta.split(' ')[0] : d.etiqueta}
                  </text>
                </g>
              );
            })}
            <line
              className="grafico-base"
              x1={m.izquierda}
              x2={horizontal ? m.izquierda : ancho - m.derecha}
              y1={horizontal ? m.arriba : m.arriba + areaAlto}
              y2={m.arriba + areaAlto}
            />
          </svg>
        ) : (
          <div style={{ height: alto }} />
        )}
        {sinDatos ? <p className="grafico-vacio">{vacio}</p> : null}
        {activo !== null && !sinDatos ? (
          <div className={`grafico-tooltip ${horizontal ? 'lateral' : ''}`} style={posTooltip(activo)}>
            <strong>{datos[activo].etiqueta}</strong>
            <span>{conUnidad(datos[activo].valor)}</span>
            {datos[activo].detalle ? <small>{datos[activo].detalle}</small> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

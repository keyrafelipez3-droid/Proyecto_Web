'use client';

import { useMemo, useRef, useState } from 'react';
import { num } from '@/lib/formato';
import { COLORES, pctTexto, useAncho, useVisto } from './util';

export interface Pieza {
  etiqueta: string;
  valor: number;
  detalle?: string;
}

interface Caja {
  x: number;
  y: number;
  w: number;
  h: number;
  i: number;
}

/* Algoritmo "squarified": reparte el rectángulo en cajas lo más cuadradas posible */
function repartir(valores: number[], ancho: number, alto: number): Caja[] {
  const total = valores.reduce((s, v) => s + v, 0);
  if (!total || !ancho || !alto) return [];
  const areas = valores.map((v, i) => ({ a: (v / total) * ancho * alto, i }));
  const cajas: Caja[] = [];
  let x = 0;
  let y = 0;
  let w = ancho;
  let h = alto;
  let fila: typeof areas = [];
  const peor = (f: typeof areas, lado: number) => {
    const s = f.reduce((t, c) => t + c.a, 0);
    const max = Math.max(...f.map((c) => c.a));
    const min = Math.min(...f.map((c) => c.a));
    return Math.max((lado * lado * max) / (s * s), (s * s) / (lado * lado * min));
  };
  const cerrar = () => {
    const s = fila.reduce((t, c) => t + c.a, 0);
    if (w >= h) {
      const fw = s / h;
      let yy = y;
      for (const c of fila) {
        const ch = c.a / fw;
        cajas.push({ x, y: yy, w: fw, h: ch, i: c.i });
        yy += ch;
      }
      x += fw;
      w -= fw;
    } else {
      const fh = s / w;
      let xx = x;
      for (const c of fila) {
        const cw = c.a / fh;
        cajas.push({ x: xx, y, w: cw, h: fh, i: c.i });
        xx += cw;
      }
      y += fh;
      h -= fh;
    }
    fila = [];
  };
  for (const c of areas) {
    const lado = Math.min(w, h);
    if (fila.length === 0 || peor([...fila, c], lado) <= peor(fila, lado)) fila.push(c);
    else {
      cerrar();
      fila.push(c);
    }
  }
  if (fila.length) cerrar();
  return cajas;
}

/* Mosaico: cada producto ocupa un área proporcional a su valor */
export function Mosaico({ datos, unidad = '', alto = 280, maximo = 10 }: { datos: Pieza[]; unidad?: string; alto?: number; maximo?: number }) {
  const [ref, ancho] = useAncho<HTMLDivElement>();
  const visto = useVisto(ref);
  const [activo, setActivo] = useState<number | null>(null);
  const ordenados = useMemo(() => {
    const o = [...datos].filter((d) => d.valor > 0).sort((a, b) => b.valor - a.valor);
    if (o.length <= maximo) return o;
    const resto = o.slice(maximo - 1);
    return [...o.slice(0, maximo - 1), { etiqueta: `Otros (${resto.length})`, valor: resto.reduce((s, d) => s + d.valor, 0) }];
  }, [datos, maximo]);
  const total = ordenados.reduce((s, d) => s + d.valor, 0);
  const cajas = repartir(
    ordenados.map((d) => d.valor),
    ancho,
    alto,
  );

  return (
    <div className="g-mosaico" ref={ref} style={{ height: alto }}>
      <table className="sr-only">
        <tbody>
          {ordenados.map((d) => (
            <tr key={d.etiqueta}>
              <th scope="row">{d.etiqueta}</th>
              <td>
                {num(d.valor)} {unidad}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {cajas.map((c) => {
        const d = ordenados[c.i];
        const conNombre = c.w > 54 && c.h > 30;
        const conValor = c.w > 96 && c.h > 62;
        return (
          <div
            key={d.etiqueta}
            className={`g-pieza${visto ? ' visto' : ''}${activo !== null && activo !== c.i ? ' atenuado' : ''}`}
            style={{ left: c.x, top: c.y, width: c.w, height: c.h, ['--c' as string]: COLORES[c.i % COLORES.length], transitionDelay: `${c.i * 55}ms` }}
            onPointerEnter={() => setActivo(c.i)}
            onPointerLeave={() => setActivo(null)}
            title={`${d.etiqueta}: ${num(d.valor)} ${unidad}${d.detalle ? ` · ${d.detalle}` : ''}`}
            aria-hidden
          >
            <div className="g-pieza-cara">
              {conNombre ? <strong>{d.etiqueta}</strong> : null}
              {conValor ? (
                <span>
                  {num(d.valor)} {unidad} · {pctTexto((d.valor / total) * 100)}
                </span>
              ) : null}
              {conValor && d.detalle && c.h > 96 ? <small>{d.detalle}</small> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

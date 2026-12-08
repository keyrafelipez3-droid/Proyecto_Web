'use client';

import { useRef, useState } from 'react';
import { ChartPie, ChartBarBig, Donut, LayoutGrid } from 'lucide-react';
import { num } from '@/lib/formato';
import { Tarjeta } from './Tarjeta';
import { Dona, agrupar, type Parte } from './GraficoDona';
import { Mosaico } from './GraficoMosaico';
import { COLORES, useVisto } from './util';

/* Barras horizontales redondeadas, ordenadas de mayor a menor: la mejor forma de comparar nombres largos */
export function BarrasHorizontales({ datos, unidad = '', maximo = 6 }: { datos: Parte[]; unidad?: string; maximo?: number }) {
  const caja = useRef<HTMLOListElement>(null);
  const visto = useVisto(caja);
  const partes = agrupar(datos, maximo);
  const max = Math.max(1, ...partes.map((p) => p.valor));
  const total = partes.reduce((s, p) => s + p.valor, 0);
  return (
    <ol className="g-barrash" ref={caja}>
      {partes.map((p, i) => (
        <li key={p.etiqueta}>
          <span className="g-barrash-nombre">{p.etiqueta}</span>
          <span className="g-barrash-pista">
            <span
              className="g-barrash-relleno"
              style={{ width: visto ? `${Math.max(2, (p.valor / max) * 100)}%` : 0, background: COLORES[i % COLORES.length], transitionDelay: `${i * 70}ms` }}
            />
          </span>
          <span className="g-barrash-valor">
            {num(p.valor)} {unidad}
            <small>{total ? Math.round((p.valor / total) * 100) : 0} %</small>
          </span>
        </li>
      ))}
    </ol>
  );
}

const FORMAS = [
  { id: 'dona', texto: 'Dona', icono: Donut },
  { id: 'pastel', texto: 'Pastel', icono: ChartPie },
  { id: 'barras', texto: 'Barras', icono: ChartBarBig },
  { id: 'mosaico', texto: 'Mosaico', icono: LayoutGrid },
] as const;
type Forma = (typeof FORMAS)[number]['id'];

/* La misma información en cuatro formas: cada quien elige la que entiende mejor */
export function GraficoDistribucion({ titulo, datos, unidad = '' }: { titulo: string; datos: Parte[]; unidad?: string }) {
  const [forma, setForma] = useState<Forma>('dona');
  return (
    <Tarjeta
      titulo={titulo}
      ayuda="Elige cómo quieres ver el reparto."
      accion={
        <div className="g-selector no-imprimir" role="radiogroup" aria-label="Tipo de gráfico">
          {FORMAS.map((f) => (
            <button key={f.id} type="button" role="radio" aria-checked={forma === f.id} className={forma === f.id ? 'activo' : undefined} onClick={() => setForma(f.id)}>
              <f.icono size={17} aria-hidden />
              {f.texto}
            </button>
          ))}
        </div>
      }
    >
      {() => (
        <div className="g-forma" key={forma}>
          {forma === 'dona' || forma === 'pastel' ? <Dona datos={datos} unidad={unidad} pastel={forma === 'pastel'} /> : null}
          {forma === 'barras' ? <BarrasHorizontales datos={datos} unidad={unidad} /> : null}
          {forma === 'mosaico' ? <Mosaico datos={datos.filter((d) => d.valor > 0)} unidad={unidad} alto={300} maximo={6} /> : null}
        </div>
      )}
    </Tarjeta>
  );
}

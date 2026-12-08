'use client';

import { useRef, useState } from 'react';
import { useVisto } from './util';

export interface Dia {
  /** Fecha en formato AAAA-MM-DD (hora de Bolivia) */
  fecha: string;
  cantidad: number;
  detalle?: string;
}

const SEMANA = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

const aFecha = (d: Date) => d.toLocaleDateString('en-CA');

/* Calendario de calor: cada cuadro es un día y el color más fuerte indica más lotes que vencen ese día */
export function CalendarioCalor({ dias, inicio, semanas = 5 }: { dias: Dia[]; inicio: string; semanas?: number }) {
  const caja = useRef<HTMLDivElement>(null);
  const visto = useVisto(caja);
  const [activo, setActivo] = useState<string | null>(null);
  const porFecha = new Map(dias.map((d) => [d.fecha, d]));
  const max = Math.max(1, ...dias.map((d) => d.cantidad));
  const hoy = new Date(`${inicio}T12:00:00`);
  const lunes = new Date(hoy);
  lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
  const celdas = Array.from({ length: semanas * 7 }, (_, i) => {
    const d = new Date(lunes);
    d.setDate(lunes.getDate() + i);
    return d;
  });
  const nivel = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));
  const enfoque = activo ? porFecha.get(activo) : null;

  return (
    <div className="g-calor" ref={caja}>
      <div className="g-calor-semana" aria-hidden>
        {SEMANA.map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
      <div className="g-calor-rejilla" role="grid" aria-label="Lotes que vencen por día">
        {celdas.map((d, i) => {
          const f = aFecha(d);
          const info = porFecha.get(f);
          const pasado = f < inicio;
          const n = info?.cantidad ?? 0;
          const primero = d.getDate() === 1 || i === 0;
          return (
            <div
              key={f}
              role="gridcell"
              className={`g-dia n${nivel(n)}${pasado ? ' pasado' : ''}${f === inicio ? ' hoy' : ''}${visto ? ' visto' : ''}`}
              style={{ transitionDelay: `${i * 12}ms` }}
              aria-label={`${d.toLocaleDateString('es-BO', { day: 'numeric', month: 'long' })}: ${n} lote(s)`}
              onPointerEnter={() => setActivo(f)}
              onPointerLeave={() => setActivo(null)}
            >
              <span>{primero ? d.toLocaleDateString('es-BO', { day: 'numeric', month: 'short' }).replace('.', '') : d.getDate()}</span>
            </div>
          );
        })}
      </div>
      <div className="g-calor-pie">
        <p className="g-calor-detalle" aria-live="polite">
          {activo
            ? `${new Date(`${activo}T12:00:00`).toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' })}: ${
                enfoque ? `${enfoque.cantidad} lote(s)${enfoque.detalle ? `, ${enfoque.detalle}` : ''}` : 'ningún lote vence'
              }`
            : 'Pasa el cursor sobre un día para ver qué vence.'}
        </p>
        <span className="g-calor-escala" aria-hidden>
          menos
          {[0, 1, 2, 3, 4].map((n) => (
            <i key={n} className={`g-dia n${n} visto`} />
          ))}
          más
        </span>
      </div>
    </div>
  );
}

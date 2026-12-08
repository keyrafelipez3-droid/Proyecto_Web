'use client';

import { useMemo, useRef, useState } from 'react';
import { num } from '@/lib/formato';
import { Tarjeta } from './Tarjeta';
import { ALTO, ANCHO, DEPARTAMENTOS, proyectar } from './bolivia';
import { useVisto } from './util';

export interface ConteoDepartamento {
  organizaciones: number;
  donantes: number;
  acopio: number;
  emergencias: number;
  equipo: number;
  personasAtendidas: number;
}

export interface PuntoMapa {
  capa: 'organizacion' | 'donante' | 'acopio' | 'emergencia';
  tipo: string;
  nombre: string;
  departamento: string | null;
  lat: number;
  lng: number;
  detalle?: string;
}

export interface DatosMapa {
  departamentos: Record<string, ConteoDepartamento>;
  puntos: PuntoMapa[];
  sinUbicar: number;
}

const CAPAS = [
  { id: 'todo', texto: 'Todo', clave: null, color: 'var(--pelaje)' },
  { id: 'organizacion', texto: 'Organizaciones', clave: 'organizaciones', color: '#3f8f3f' },
  { id: 'donante', texto: 'Donantes', clave: 'donantes', color: '#f39900' },
  { id: 'acopio', texto: 'Acopio y bodegas', clave: 'acopio', color: '#2f6db5' },
  { id: 'emergencia', texto: 'Emergencias', clave: 'emergencias', color: '#c02126' },
  { id: 'equipo', texto: 'Equipo', clave: 'equipo', color: '#5a3b28' },
] as const;
type Capa = (typeof CAPAS)[number]['id'];

const total = (c: ConteoDepartamento) => c.organizaciones + c.donantes + c.acopio + c.emergencias + c.equipo;

/* Rampa cálida del oso: de la piedra al rojo corazón */
const RAMPA = ['#f3ece3', '#fbe1bd', '#f7b867', '#ea7b32', '#c9302a'];

/* Mapa de Bolivia por departamento con los lugares marcados. Solo Bolivia, sin mapa base externo. */
/* Capas que se pueden mostrar en la página pública: sin equipo ni emergencias */
const CAPAS_PUBLICAS: Capa[] = ['todo', 'organizacion', 'donante', 'acopio'];

export function MapaBolivia({ datos, publico = false }: { datos: DatosMapa; publico?: boolean }) {
  const caja = useRef<HTMLDivElement>(null);
  const visto = useVisto(caja);
  const [capa, setCapa] = useState<Capa>('todo');
  const [activo, setActivo] = useState<string | null>(null);
  const [puntoActivo, setPuntoActivo] = useState<number | null>(null);
  const info = CAPAS.find((c) => c.id === capa)!;
  const capas = publico ? CAPAS.filter((c) => CAPAS_PUBLICAS.includes(c.id)) : CAPAS;

  const valor = (id: string) => {
    const c = datos.departamentos[id];
    if (!c) return 0;
    if (info.clave) return c[info.clave] ?? 0;
    return publico ? (c.organizaciones ?? 0) + (c.donantes ?? 0) + (c.acopio ?? 0) : total(c);
  };
  const max = Math.max(1, ...DEPARTAMENTOS.map((d) => valor(d.id)));
  const color = (v: number) => (v === 0 ? RAMPA[0] : RAMPA[Math.min(4, 1 + Math.floor((v / max) * 3.999))]);
  const puntos = useMemo(
    () => datos.puntos.map((p, i) => ({ ...p, i, xy: proyectar(p.lng, p.lat) })).filter((p) => capa === 'todo' || p.capa === capa),
    [datos.puntos, capa],
  );
  const enfoque = activo ? DEPARTAMENTOS.find((d) => d.id === activo) : null;
  const conteo = enfoque ? datos.departamentos[enfoque.id] : null;
  const totalPais = DEPARTAMENTOS.reduce((s, d) => s + valor(d.id), 0);
  const ranking = [...DEPARTAMENTOS].map((d) => ({ d, v: valor(d.id) })).sort((a, b) => b.v - a.v);

  return (
    <Tarjeta
      titulo="Dónde estamos en Bolivia"
      ayuda={
        publico
          ? 'El color de cada departamento muestra cuántas organizaciones, donantes y bodegas hay registrados.'
          : 'El color de cada departamento muestra cuántos registros hay. Los puntos son lugares marcados en el mapa.'
      }
      className="g-mapa-tarjeta"
      accion={
        <div className="g-selector" role="radiogroup" aria-label="Qué mostrar en el mapa">
          {capas.map((c) => (
            <button key={c.id} type="button" role="radio" aria-checked={capa === c.id} className={capa === c.id ? 'activo' : undefined} onClick={() => setCapa(c.id)}>
              {c.id !== 'todo' ? <span className="g-leyenda-punto" style={{ background: c.color }} aria-hidden /> : null}
              {c.texto}
            </button>
          ))}
        </div>
      }
    >
      {(idTitulo) => (
        <div className="g-mapa" ref={caja}>
          <table className="sr-only" aria-labelledby={idTitulo}>
            <thead>
              <tr>
                <th>Departamento</th>
                <th>Organizaciones</th>
                <th>Donantes</th>
                <th>Acopio y bodegas</th>
                {publico ? null : <th>Emergencias activas</th>}
                {publico ? null : <th>Equipo</th>}
              </tr>
            </thead>
            <tbody>
              {DEPARTAMENTOS.map((d) => {
                const c = datos.departamentos[d.id];
                return (
                  <tr key={d.id}>
                    <th scope="row">{d.nombre}</th>
                    <td>{c?.organizaciones ?? 0}</td>
                    <td>{c?.donantes ?? 0}</td>
                    <td>{c?.acopio ?? 0}</td>
                    {publico ? null : <td>{c?.emergencias ?? 0}</td>}
                    {publico ? null : <td>{c?.equipo ?? 0}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="g-mapa-lienzo" aria-hidden>
            <svg viewBox={`-14 -14 ${ANCHO + 28} ${ALTO + 34}`} className={visto ? 'visto' : undefined}>
              <defs>
                <filter id="g-mapa-relieve" x="-10%" y="-10%" width="120%" height="120%">
                  <feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b" />
                  <feSpecularLighting in="b" surfaceScale="3" specularConstant="0.55" specularExponent="18" lightingColor="#fff" result="l">
                    <feDistantLight azimuth="225" elevation="48" />
                  </feSpecularLighting>
                  <feComposite in="l" in2="SourceAlpha" operator="in" result="l2" />
                  <feComposite in="SourceGraphic" in2="l2" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0" />
                </filter>
              </defs>
              {/* Canto del mapa: la misma forma, más oscura y corrida, para que se vea en relieve */}
              <g className="g-mapa-canto">
                {DEPARTAMENTOS.map((d) => (
                  <path key={d.id} d={d.d} />
                ))}
              </g>
              <g filter="url(#g-mapa-relieve)">
                {DEPARTAMENTOS.map((d, i) => (
                  <path
                    key={d.id}
                    d={d.d}
                    className={`g-mapa-dep${activo === d.id ? ' activo' : ''}`}
                    fill={color(valor(d.id))}
                    style={{ transitionDelay: `${i * 60}ms` }}
                    onPointerEnter={() => setActivo(d.id)}
                    onPointerLeave={() => setActivo(null)}
                  />
                ))}
              </g>
              {DEPARTAMENTOS.map((d) => {
                const [x, y] = proyectar(...d.centro);
                return <circle key={d.id} cx={x} cy={y} r="3.5" className="g-mapa-capital" />;
              })}
              {DEPARTAMENTOS.map((d) => (
                <g key={d.id} className="g-mapa-etiqueta" transform={`translate(${d.rotulo[0]} ${d.rotulo[1]})`}>
                  <text y={-4} textAnchor="middle" className="g-mapa-nombre">
                    {d.nombre}
                  </text>
                  <text y={18} textAnchor="middle" className="g-mapa-cifra">
                    {num(valor(d.id))}
                  </text>
                </g>
              ))}
              {puntos.map((p, k) => {
                const c = CAPAS.find((x) => x.id === p.capa)!.color;
                return (
                  <g
                    key={p.i}
                    className={`g-mapa-pin${puntoActivo === p.i ? ' activo' : ''}`}
                    transform={`translate(${p.xy[0]} ${p.xy[1]})`}
                    style={{ transitionDelay: `${400 + k * 25}ms` }}
                    onPointerEnter={() => setPuntoActivo(p.i)}
                    onPointerLeave={() => setPuntoActivo(null)}
                  >
                    <ellipse cx="0" cy="1.5" rx="6" ry="2.6" className="g-mapa-pin-sombra" />
                    <path d="M0 0 C -4 -8 -10 -12 -10 -19 A10 10 0 1 1 10 -19 C 10 -12 4 -8 0 0 Z" fill={c} />
                    <circle cx="0" cy="-19" r="3.8" fill="#fff" />
                  </g>
                );
              })}
            </svg>
            {puntoActivo !== null ? (
              (() => {
                const p = datos.puntos[puntoActivo];
                const [x, y] = proyectar(p.lng, p.lat);
                return (
                  <div className="g-tooltip" style={{ left: `${((x + 14) / (ANCHO + 28)) * 100}%`, top: `${((y - 26 + 14) / (ALTO + 34)) * 100}%` }}>
                    <strong>{p.nombre}</strong>
                    <span>{CAPAS.find((c) => c.id === p.capa)?.texto}</span>
                    {p.detalle ? <small>{p.detalle}</small> : null}
                  </div>
                );
              })()
            ) : null}
          </div>
          <aside className="g-mapa-panel">
            {enfoque && conteo ? (
              <div className="g-mapa-ficha g-forma" key={enfoque.id}>
                <h3>{enfoque.nombre}</h3>
                <p className="g-ayuda">Capital: {enfoque.capital}</p>
                <dl>
                  <div><dt>Organizaciones</dt><dd>{num(conteo.organizaciones)}</dd></div>
                  {publico ? null : <div><dt>Personas atendidas</dt><dd>{num(conteo.personasAtendidas)}</dd></div>}
                  <div><dt>Donantes</dt><dd>{num(conteo.donantes)}</dd></div>
                  <div><dt>Acopio y bodegas</dt><dd>{num(conteo.acopio)}</dd></div>
                  {publico ? null : <div><dt>Emergencias activas</dt><dd>{num(conteo.emergencias)}</dd></div>}
                  {publico ? null : <div><dt>Equipo</dt><dd>{num(conteo.equipo)}</dd></div>}
                </dl>
              </div>
            ) : (
              <div className="g-mapa-ficha">
                <h3>
                  {num(totalPais)} <small>{info.id === 'todo' ? 'registros' : info.texto.toLowerCase()}</small>
                </h3>
                <ol className="g-mapa-ranking">
                  {ranking.slice(0, 5).map(({ d, v }) => (
                    <li key={d.id} onPointerEnter={() => setActivo(d.id)} onPointerLeave={() => setActivo(null)}>
                      <span>{d.nombre}</span>
                      <span className="g-barrash-pista">
                        <span className="g-barrash-relleno" style={{ width: visto ? `${(v / max) * 100}%` : 0, background: info.color }} />
                      </span>
                      <strong>{num(v)}</strong>
                    </li>
                  ))}
                </ol>
                <p className="g-ayuda">Pasa el cursor por un departamento para ver su detalle.</p>
              </div>
            )}
            <div className="g-mapa-escala" aria-hidden>
              <span>menos</span>
              {RAMPA.map((c) => (
                <i key={c} style={{ background: c }} />
              ))}
              <span>más</span>
            </div>
            {!publico && datos.sinUbicar > 0 ? (
              <p className="g-mapa-aviso">
                {num(datos.sinUbicar)} registro(s) todavía no tienen departamento. Complétalo en su ficha con «Ubicación en Bolivia».
              </p>
            ) : null}
          </aside>
        </div>
      )}
    </Tarjeta>
  );
}

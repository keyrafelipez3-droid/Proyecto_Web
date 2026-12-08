'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { bs, etiqueta, fecha, num } from '@/lib/formato';
import { Estado } from '@/components/ui/Estado';
import { Donar } from './Donar';

interface Resumen {
  donante: { nombre: string; tipo: string };
  donaciones: number;
  recibidas: number;
  kgDonados: number;
  aportesBs: number;
  aportes: number;
  conveniosVigentes: number;
  impacto: { unidadesEntregadas: number; entregas: number; solicitudesAtendidas: number };
}

export function TableroDonante() {
  const [r, setR] = useState<Resumen | null>(null);
  const [donaciones, setDonaciones] = useState<any[]>([]);
  const [aportes, setAportes] = useState<any[]>([]);
  const [convenios, setConvenios] = useState<any[]>([]);
  const [error, setError] = useState('');

  const cargar = () => {
    api<Resumen>('/mi/donante/resumen').then(setR).catch((e) => setError(e.message));
    api<any[]>('/mi/donante/donaciones').then(setDonaciones).catch(() => undefined);
    api<any[]>('/mi/donante/aportes').then(setAportes).catch(() => undefined);
    api<any[]>('/mi/donante/convenios').then(setConvenios).catch(() => undefined);
  };

  useEffect(cargar, []);

  if (error) {
    return (
      <div className="pagina">
        <h1>Mi portal de donante</h1>
        <div className="aviso-info">{error}</div>
      </div>
    );
  }

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>Gracias, {r?.donante.nombre ?? '…'}</h1>
          <p className="descripcion">
            Aquí ves todo lo que donaste al Banco de Alimentos y a cuántas personas llegó. Tus <Link href="/constancias">constancias de donación</Link> con el valor en Bs están
            listas para tu contabilidad.
          </p>
        </div>
        <Donar alTerminar={cargar} />
      </header>
      {r ? (
        <div className="tarjetas">
          <div className="tarjeta destacada">
            <span className="tarjeta-valor">{num(r.impacto.entregas)}</span>
            <span className="tarjeta-titulo">Entregas que incluyeron tus alimentos</span>
          </div>
          <div className="tarjeta">
            <span className="tarjeta-valor">{num(r.kgDonados)} kg</span>
            <span className="tarjeta-titulo">Alimentos donados</span>
          </div>
          <div className="tarjeta">
            <span className="tarjeta-valor">{num(r.recibidas)}</span>
            <span className="tarjeta-titulo">Donaciones recibidas</span>
          </div>
          <div className="tarjeta">
            <span className="tarjeta-valor">{bs(r.aportesBs)}</span>
            <span className="tarjeta-titulo">Aportes en dinero</span>
          </div>
          <div className="tarjeta">
            <span className="tarjeta-valor">{num(r.conveniosVigentes)}</span>
            <span className="tarjeta-titulo">Convenios vigentes</span>
          </div>
        </div>
      ) : null}

      <section className="panel">
        <h2>Mis donaciones</h2>
        {donaciones.length === 0 ? (
          <p className="vacio">Todavía no hay donaciones registradas a tu nombre.</p>
        ) : (
          <div className="tabla-contenedor">
            <table className="tabla compacta">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Lugar</th>
                  <th className="num">Peso</th>
                  <th>Productos</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {donaciones.map((d) => (
                  <tr key={d._id}>
                    <td>{fecha(d.fecha)}</td>
                    <td>{d.ubicacion ?? etiqueta(d.punto)}</td>
                    <td className="num">{num(d.pesoKg)} kg</td>
                    <td>
                      {d.lotes?.length
                        ? d.lotes.map((l: any) => `${l.producto} (${num(l.cantidad)} ${l.unidad})`).join(', ')
                        : d.observaciones
                          ? <span className="ayuda">Anunciaste: {d.observaciones}</span>
                          : '—'}
                    </td>
                    <td>
                      <Estado valor={d.estado} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="dos-columnas separado-arriba">
        <section className="panel">
          <h2>Mis aportes</h2>
          {aportes.length === 0 ? (
            <p className="vacio">Sin aportes en dinero.</p>
          ) : (
            <div className="tabla-contenedor">
              <table className="tabla compacta">
                <tbody>
                  {aportes.map((a) => (
                    <tr key={a._id}>
                      <td>{fecha(a.fecha)}</td>
                      <td>{etiqueta(a.formaPago)}</td>
                      <td className="num">{bs(a.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="panel">
          <h2>Mis convenios</h2>
          {convenios.length === 0 ? (
            <p className="vacio">Sin convenios firmados.</p>
          ) : (
            <ul className="lista-simple">
              {convenios.map((c) => (
                <li key={c._id}>
                  v{c.version} · {etiqueta(c.frecuencia)} · {fecha(c.vigencia?.desde)} – {fecha(c.vigencia?.hasta)} · <Estado valor={c.estado} />
                  {c.pdf ? (
                    <>
                      {' '}
                      ·{' '}
                      <a href={c.pdf} target="_blank" rel="noreferrer">
                        PDF
                      </a>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

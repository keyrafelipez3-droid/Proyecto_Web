'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Estado } from '@/components/ui/Estado';
import { fecha, num, ref } from '@/lib/formato';

const dia = (n: number) => new Date(Date.now() + n * 86400000).toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' });

export default function RecojosPage() {
  const [desde, setDesde] = useState(dia(0));
  const [hasta, setHasta] = useState(dia(7));
  const [lista, setLista] = useState<any[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    api<any[]>(`/donaciones/agenda?desde=${desde}&hasta=${hasta}`)
      .then(setLista)
      .catch((e) => setError(e.message));
  }, [desde, hasta]);

  const porDia = new Map<string, any[]>();
  for (const d of lista ?? []) {
    const k = String(d.recojoFecha ?? d.fecha).slice(0, 10);
    porDia.set(k, [...(porDia.get(k) ?? []), d]);
  }

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>Agenda de recojos</h1>
          <p className="descripcion">Donaciones anunciadas o programadas por día: hora, dirección, vehículo y quién va. Se asignan al editar la donación.</p>
        </div>
        <Link className="boton secundario" href="/donaciones">
          Ir a donaciones
        </Link>
      </header>
      <div className="barra">
        <label>
          Desde <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label>
          Hasta <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </label>
        <span className="contador">{lista ? `${lista.length} donación(es)` : ''}</span>
      </div>
      {error ? <div className="error">{error}</div> : null}
      {lista?.length === 0 ? <p className="vacio">No hay recojos ni entregas anunciadas en esas fechas.</p> : null}
      {[...porDia.entries()].map(([d, items]) => (
        <section key={d} className="panel separado">
          <h2>{fecha(`${d}T00:00:00.000Z`)}</h2>
          <table className="tabla">
            <thead>
              <tr>
                <th>Hora</th>
                <th>Donante</th>
                <th>Tipo</th>
                <th>Dirección</th>
                <th>Vehículo</th>
                <th>Quién va</th>
                <th>Peso aprox.</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {items.map((x) => (
                <tr key={x._id}>
                  <td>{x.recojoHora ?? '—'}</td>
                  <td>
                    <Link href={`/donaciones/${x._id}`}>{ref(x.donanteId)}</Link>
                    {x.donanteId?.contacto?.telefono ? <small> · {x.donanteId.contacto.telefono}</small> : null}
                  </td>
                  <td>{x.punto === 'recojo' ? 'Recojo' : `Llega a ${ref(x.ubicacionId)}`}</td>
                  <td>{x.recojoDireccion ?? x.donanteId?.direccion ?? '—'}</td>
                  <td>{x.recojoVehiculo ?? '—'}</td>
                  <td>{x.recojoResponsableId ? ref(x.recojoResponsableId) : x.punto === 'recojo' ? <span className="error-texto">Sin asignar</span> : '—'}</td>
                  <td>{x.pesoKg ? `${num(x.pesoKg)} kg` : '—'}</td>
                  <td>
                    <Estado valor={x.estado} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

'use client';

import { use, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ALTO, ANCHO, DEPARTAMENTOS, departamentoDe, proyectar } from '@/components/graficos/bolivia';
import '@/components/graficos/graficos.css';
import type { Geo } from '@/components/ui/CampoUbicacion';
import { Estado } from '@/components/ui/Estado';
import { api, type Pagina } from '@/lib/api';
import { etiqueta, fecha, num } from '@/lib/formato';

interface Organizacion {
  nombre: string;
  tipo: string;
  estado: string;
  zona?: string;
  personasAtendidas: number;
  responsable?: { nombre?: string; telefono?: string };
  documentoId?: { url?: string };
  geo?: Geo;
}

interface Solicitud {
  _id: string;
  createdAt: string;
  fechaRequerida?: string;
  prioridad: string;
  estado: string;
}

interface Entrega {
  _id: string;
  codigo: string;
  fecha: string;
  recibidoPor?: { nombre: string };
  personas: number;
}

function MapaOrganizacion({ geo }: { geo?: Geo }) {
  const { departamento, municipio, lat, lng } = geo ?? {};
  const punto = typeof lat === 'number' && typeof lng === 'number' && departamentoDe(lng, lat);
  const region = DEPARTAMENTOS.find((d) => d.id === departamento) || punto;
  const posicion = punto && proyectar(lng!, lat!);
  const ubicacion = [municipio, region && region.nombre].filter(Boolean).join(', ');

  return (
    <section className="panel">
      <h2>Ubicación en Bolivia</h2>
      {ubicacion ? <p>{ubicacion}</p> : null}
      {region ? (
        <div className="ubic-mapa">
          <svg viewBox={`-10 -10 ${ANCHO + 20} ${ALTO + 20}`} role="img" aria-label={`Mapa de Bolivia. ${posicion ? 'Punto registrado' : 'Departamento registrado'} en ${region.nombre}`} style={{ cursor: 'default' }}>
            <g className="ubic-sombra" aria-hidden>
              {DEPARTAMENTOS.map((d) => <path key={d.id} d={d.d} />)}
            </g>
            {DEPARTAMENTOS.map((d) => (
              <path key={d.id} d={d.d} className={`ubic-dep${d.id === region.id ? ' activo' : ''}`}>
                <title>{d.nombre}</title>
              </path>
            ))}
            {posicion ? (
              <g className="ubic-pin" transform={`translate(${posicion[0]} ${posicion[1]}) scale(1.7)`}>
                <path d="M0 0 C -6 -12 -16 -18 -16 -30 A16 16 0 1 1 16 -30 C 16 -18 6 -12 0 0 Z" />
                <circle cx="0" cy="-30" r="6" fill="#fff" />
              </g>
            ) : null}
          </svg>
        </div>
      ) : <p className="ayuda">La organización aún no tiene una ubicación marcada en el mapa.</p>}
    </section>
  );
}

function Historial<T extends { _id: string }>({ titulo, ruta, vacio, columnas }: {
  titulo: string;
  ruta: string;
  vacio: string;
  columnas: { titulo: string; render: (fila: T) => ReactNode }[];
}) {
  const [page, setPage] = useState(1);
  const [pagina, setPagina] = useState<Pagina<T>>();
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    api<Pagina<T>>(`${ruta}&page=${page}&limit=15`)
      .then((datos) => { if (vigente) setPagina(datos); })
      .catch((e: Error) => { if (vigente) setError(e.message); });
    return () => { vigente = false; };
  }, [ruta, page]);

  const cambiarPagina = (nueva: number) => {
    setPagina(undefined);
    setError('');
    setPage(nueva);
  };
  const totalPaginas = pagina ? Math.ceil(pagina.total / pagina.limit) : 0;

  return (
    <section className="panel">
      <h2>{titulo}</h2>
      {error ? <p className="error" role="alert">{error}</p> : null}
      {!pagina && !error ? <p className="ayuda" role="status">Cargando…</p> : null}
      {pagina && pagina.data.length === 0 ? <p className="ayuda">{vacio}</p> : null}
      {pagina && pagina.data.length > 0 ? (
        <div className="tabla-contenedor">
          <table className="tabla compacta">
            <thead><tr>{columnas.map((c) => <th key={c.titulo} scope="col">{c.titulo}</th>)}</tr></thead>
            <tbody>
              {pagina.data.map((fila) => (
                <tr key={fila._id}>{columnas.map((c) => <td key={c.titulo}>{c.render(fila)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {page > 1 || totalPaginas > 1 ? (
        <div className="paginacion">
          <button className="boton secundario" disabled={page <= 1} onClick={() => cambiarPagina(page - 1)}>Anterior</button>
          <span>{totalPaginas ? `Página ${page} de ${totalPaginas}` : `Página ${page}`}</span>
          <button className="boton secundario" disabled={page >= totalPaginas} onClick={() => cambiarPagina(page + 1)}>Siguiente</button>
        </div>
      ) : null}
    </section>
  );
}

function DetalleOrganizacion({ id }: { id: string }) {
  const [organizacion, setOrganizacion] = useState<Organizacion>();
  const [error, setError] = useState('');
  const idRuta = encodeURIComponent(id);

  useEffect(() => {
    let vigente = true;
    api<Organizacion>(`/organizaciones/${idRuta}`)
      .then((datos) => { if (vigente) setOrganizacion(datos); })
      .catch((e: Error) => { if (vigente) setError(e.message); });
    return () => { vigente = false; };
  }, [idRuta]);

  return (
    <div className="pagina">
      <Link href="/organizaciones" className="boton-texto con-icono volver">
        <ArrowLeft aria-hidden size={16} /> Volver a organizaciones
      </Link>
      {error ? <p className="error" role="alert">{error}</p> : null}
      {!organizacion && !error ? <p className="ayuda" role="status">Cargando la organización…</p> : null}
      {organizacion ? (
        <>
          <header className="pagina-cabecera">
            <div>
              <h1>{organizacion.nombre}</h1>
              <p className="descripcion">{etiqueta(organizacion.tipo)}</p>
            </div>
            <Estado valor={organizacion.estado} />
          </header>
          <section className="panel">
            <h2>Datos de la organización</h2>
            <dl className="comprobante-datos">
              <div><dt>Zona</dt><dd>{organizacion.zona || '—'}</dd></div>
              <div><dt>Personas atendidas</dt><dd>{num(organizacion.personasAtendidas)}</dd></div>
              <div><dt>Responsable</dt><dd>{organizacion.responsable?.nombre || '—'}</dd></div>
              <div><dt>Teléfono del responsable</dt><dd>{organizacion.responsable?.telefono || '—'}</dd></div>
            </dl>
            {organizacion.documentoId?.url ? (
              <a href={organizacion.documentoId.url} target="_blank" rel="noreferrer">Ver respaldo de la verificación</a>
            ) : null}
          </section>
          <MapaOrganizacion geo={organizacion.geo} />
          <Historial<Solicitud>
            titulo="Solicitudes"
            ruta={`/solicitudes?organizacionId=${idRuta}`}
            vacio="Esta organización aún no tiene solicitudes."
            columnas={[
              { titulo: 'Fecha de la solicitud', render: (s) => <Link href={`/solicitudes/${s._id}`}>{fecha(s.createdAt)}</Link> },
              { titulo: 'Fecha requerida', render: (s) => fecha(s.fechaRequerida) },
              { titulo: 'Prioridad', render: (s) => etiqueta(s.prioridad) },
              { titulo: 'Estado', render: (s) => <Estado valor={s.estado} /> },
            ]}
          />
          <Historial<Entrega>
            titulo="Entregas"
            ruta={`/entregas?organizacionId=${idRuta}&orden=fecha&dir=desc`}
            vacio="Esta organización aún no tiene entregas."
            columnas={[
              { titulo: 'Comprobante', render: (e) => <Link href={`/entregas/${e._id}`}>{e.codigo}</Link> },
              { titulo: 'Fecha de entrega', render: (e) => fecha(e.fecha) },
              { titulo: 'Recibido por', render: (e) => e.recibidoPor?.nombre || '—' },
              { titulo: 'Personas beneficiadas', render: (e) => num(e.personas) },
            ]}
          />
        </>
      ) : null}
    </div>
  );
}

export default function OrganizacionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <DetalleOrganizacion key={id} id={id} />;
}

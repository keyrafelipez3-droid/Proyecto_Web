'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarClock, CircleX, PackageOpen, Truck } from 'lucide-react';
import { api } from '@/lib/api';
import { etiqueta, fecha, fechaHora, num, ref } from '@/lib/formato';

const COLOR_ESTADO: Record<string, string> = {
  anunciada: 'atencion',
  programada: 'info',
  recibida: 'ok',
  rechazada: 'peligro',
};

export default function DetalleDonacionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [d, setD] = useState<any>(null);
  const [lotes, setLotes] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api<any>(`/donaciones/${id}`), api<any[]>(`/donaciones/${id}/lotes`)])
      .then(([donacion, l]) => {
        setD(donacion);
        setLotes(l);
      })
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="error">{error}</div>;
  if (!d) return <p className="ayuda">Cargando la donación…</p>;

  const rechazos: any[] = d.rechazos ?? [];
  const archivos: any[] = d.archivos ?? [];
  const disponible = lotes.reduce((s, l) => s + (l.disponible ?? 0), 0);
  const inicial = lotes.reduce((s, l) => s + (l.cantidad ?? 0), 0);

  return (
    <div className="pagina">
      <Link href="/donaciones" className="boton-texto con-icono volver">
        <ArrowLeft aria-hidden size={16} />
        Volver a donaciones
      </Link>

      <header className="pagina-cabecera">
        <div>
          <p className="sobretitulo">Donación del {fecha(d.fecha)}</p>
          <h1>{ref(d.donanteId)}</h1>
          <p className="descripcion">
            {etiqueta(d.punto)} · {ref(d.ubicacionId)}
            {d.campanaId ? ` · campaña ${d.campanaId.campana?.nombre ?? d.campanaId.nombre}` : ''}
          </p>
          {d.convenioId ? (
            <p className="ayuda">
              Según el convenio versión {d.convenioId.version} ({etiqueta(d.convenioId.estado)})
              {d.convenioId.archivoId?.url ? (
                <>
                  {' · '}
                  <a href={d.convenioId.archivoId.url} target="_blank" rel="noreferrer">
                    Ver PDF firmado
                  </a>
                </>
              ) : null}
            </p>
          ) : null}
        </div>
        <span className={`estado estado-${COLOR_ESTADO[d.estado] ?? 'neutro'}`}>{etiqueta(d.estado)}</span>
      </header>

      <div className="tarjetas">
        <div className="tarjeta">
          <span className="tarjeta-valor">{num(d.pesoKg)} kg</span>
          <span className="tarjeta-titulo">Peso recibido</span>
        </div>
        <div className="tarjeta">
          <span className="tarjeta-valor">{num(lotes.length)}</span>
          <span className="tarjeta-titulo">Lotes creados</span>
        </div>
        <div className="tarjeta">
          <span className="tarjeta-valor">{num(rechazos.length)}</span>
          <span className="tarjeta-titulo">Productos rechazados</span>
        </div>
        <div className="tarjeta">
          <span className="tarjeta-valor">{inicial > 0 ? `${Math.round(((inicial - disponible) / inicial) * 100)}%` : '—'}</span>
          <span className="tarjeta-titulo">Ya salió de la bodega</span>
        </div>
      </div>

      <section className="panel">
        <h2>Recorrido</h2>
        <ol className="linea-tiempo">
          <li className="hito hito-origen">
            <span className="hito-icono" aria-hidden>
              <CalendarClock size={18} />
            </span>
            <div>
              <strong>Registrada como {d.estado === 'programada' ? 'programada' : 'anunciada'}</strong>
              <span className="ayuda">{fechaHora(d.createdAt)}</span>
            </div>
          </li>
          {d.estado === 'recibida' ? (
            <li className="hito hito-entrada">
              <span className="hito-icono" aria-hidden>
                <Truck size={18} />
              </span>
              <div>
                <strong>Recibida en {ref(d.ubicacionId)}</strong>
                <span className="ayuda">
                  {fechaHora(d.updatedAt)}
                  {d.voluntarioId ? ` · recibió ${ref(d.voluntarioId)}` : ''} · {num(d.pesoKg)} kg
                </span>
              </div>
            </li>
          ) : null}
          {d.estado === 'rechazada' ? (
            <li className="hito hito-merma">
              <span className="hito-icono" aria-hidden>
                <CircleX size={18} />
              </span>
              <div>
                <strong>Rechazada</strong>
                <span className="ayuda">{fechaHora(d.updatedAt)}</span>
              </div>
            </li>
          ) : null}
        </ol>
        {d.observaciones ? <p className="ayuda">Observaciones: {d.observaciones}</p> : null}
      </section>

      <section className="panel">
        <h2>Lotes que entraron al inventario</h2>
        {lotes.length ? (
          <Link className="boton-texto fuerte" href={`/lotes/etiquetas?ids=${lotes.map((l) => l._id).join(',')}`}>
            Imprimir etiquetas con QR de estos lotes
          </Link>
        ) : null}
        {lotes.length === 0 ? (
          <p className="vacio">{d.estado === 'recibida' ? 'Todo lo recibido fue rechazado.' : 'Todavía no se recibió esta donación.'}</p>
        ) : (
          <div className="tabla-contenedor">
            <table className="tabla compacta">
              <thead>
                <tr>
                  <th>Lote</th>
                  <th>Producto</th>
                  <th className="num">Inicial</th>
                  <th className="num">Disponible</th>
                  <th>Vence</th>
                </tr>
              </thead>
              <tbody>
                {lotes.map((l) => (
                  <tr key={l._id}>
                    <td className="nowrap">
                      <Link className="enlace-fuerte" href={`/lotes/${l._id}`}>
                        {l.codigo}
                      </Link>
                    </td>
                    <td>{ref(l.productoId)}</td>
                    <td className="num">
                      {num(l.cantidad)} {l.productoId?.unidad}
                    </td>
                    <td className="num">
                      {num(l.disponible)} {l.productoId?.unidad}
                    </td>
                    <td>{fecha(l.vencimiento)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {rechazos.length > 0 ? (
        <section className="panel">
          <h2>Productos rechazados</h2>
          <div className="tabla-contenedor">
            <table className="tabla compacta">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th className="num">Cantidad</th>
                  <th>Motivo</th>
                </tr>
              </thead>
              <tbody>
                {rechazos.map((r, i) => (
                  <tr key={i}>
                    <td>{ref(r.productoId)}</td>
                    <td className="num">
                      {num(r.cantidad)} {r.productoId?.unidad}
                    </td>
                    <td>{r.motivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {archivos.length > 0 ? (
        <section className="panel">
          <h2>Evidencias</h2>
          <ul className="lista-simple">
            {archivos.map((a, i) => (
              <li key={a._id}>
                <a className="con-icono" href={a.url} target="_blank" rel="noreferrer">
                  <PackageOpen aria-hidden size={16} />
                  Archivo {i + 1} ({a.formato ?? a.tipo})
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

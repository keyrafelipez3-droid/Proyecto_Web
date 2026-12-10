'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { HeartHandshake, Mail, MapPin, Phone, X } from 'lucide-react';
import { api } from '@/lib/api';
import { bs, etiqueta, fecha, num } from '@/lib/formato';
import { textoGeo } from '@/components/ui/campos';
import { Estado } from '@/components/ui/Estado';

interface Resumen {
  donante: {
    _id: string;
    nombre: string;
    tipo: string;
    nitCi?: string;
    direccion?: string;
    geo?: unknown;
    activo: boolean;
    contacto?: { nombre?: string; telefono?: string; email?: string };
  };
  donaciones: number;
  recibidas: number;
  kgRecibidos: number;
  porEstado: Record<string, number>;
  ultimaDonacion: string | null;
  aportesBs: number;
  aportes: number;
  convenios: { _id: string; version: number; estado: string; vigencia?: { desde?: string; hasta?: string } }[];
  ultimas: { _id: string; fecha: string; estado: string; pesoKg?: number; punto: string }[];
}

/** Ficha del donante en un panel lateral: no ocupa espacio en la tabla. */
export function FichaDonante({ id, cerrar, filtrar }: { id: string; cerrar: () => void; filtrar?: (id: string) => void }) {
  const [r, setR] = useState<Resumen | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setR(null);
    setError('');
    api<Resumen>(`/donantes/${id}/resumen`).then(setR).catch((e) => setError((e as Error).message));
  }, [id]);

  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => e.key === 'Escape' && cerrar();
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [cerrar]);

  const d = r?.donante;
  return (
    <>
      <div className="ficha-fondo" onClick={cerrar} aria-hidden />
      <aside className="ficha-lateral" role="dialog" aria-modal="true" aria-labelledby="ficha-titulo">
        <header className="ficha-cabecera">
          <span className="icono-pagina" aria-hidden>
            <HeartHandshake size={22} />
          </span>
          <div>
            <p className="ayuda">Donante · {d ? etiqueta(d.tipo) : '…'}</p>
            <h2 id="ficha-titulo">{d?.nombre ?? 'Cargando…'}</h2>
          </div>
          <button type="button" className="boton-icono" onClick={cerrar} autoFocus>
            <X aria-hidden size={18} />
            <span className="sr-only">Cerrar ficha</span>
          </button>
        </header>
        {error ? <div className="error">{error}</div> : null}
        {!r && !error ? <span className="esqueleto" style={{ height: 160, display: 'block' }} /> : null}
        {r && d ? (
          <div className="ficha-cuerpo">
            <dl className="ficha-datos">
              {d.nitCi ? (
                <div>
                  <dt>{d.tipo === 'persona' ? 'CI' : 'NIT'}</dt>
                  <dd>{d.nitCi}</dd>
                </div>
              ) : null}
              {d.contacto?.nombre ? (
                <div>
                  <dt>Contacto</dt>
                  <dd>{d.contacto.nombre}</dd>
                </div>
              ) : null}
              {d.contacto?.telefono ? (
                <div>
                  <dt>
                    <Phone aria-hidden size={14} /> Teléfono
                  </dt>
                  <dd>
                    <a href={`tel:${d.contacto.telefono}`}>{d.contacto.telefono}</a>
                    {' · '}
                    <a href={`https://wa.me/591${d.contacto.telefono.replace(/\D/g, '').slice(-8)}`} target="_blank" rel="noreferrer">
                      WhatsApp
                    </a>
                  </dd>
                </div>
              ) : null}
              {d.contacto?.email ? (
                <div>
                  <dt>
                    <Mail aria-hidden size={14} /> Email
                  </dt>
                  <dd>
                    <a href={`mailto:${d.contacto.email}`}>{d.contacto.email}</a>
                  </dd>
                </div>
              ) : null}
              {d.direccion || textoGeo(d.geo) !== '—' ? (
                <div>
                  <dt>
                    <MapPin aria-hidden size={14} /> Ubicación
                  </dt>
                  <dd>{[d.direccion, textoGeo(d.geo) !== '—' ? textoGeo(d.geo) : ''].filter(Boolean).join(' · ')}</dd>
                </div>
              ) : null}
              <div>
                <dt>Estado</dt>
                <dd>{d.activo ? 'Activo' : 'Desactivado'}</dd>
              </div>
            </dl>

            <div className="ficha-cifras">
              <div>
                <strong>{num(r.donaciones)}</strong>
                <span>donaciones</span>
              </div>
              <div>
                <strong>{num(r.kgRecibidos)} kg</strong>
                <span>recibidos</span>
              </div>
              <div>
                <strong>{bs(r.aportesBs)}</strong>
                <span>en {r.aportes} aporte(s)</span>
              </div>
            </div>
            {r.ultimaDonacion ? <p className="ayuda">Última donación: {fecha(r.ultimaDonacion)}</p> : null}

            {r.ultimas.length ? (
              <>
                <h3>Últimas donaciones</h3>
                <ul className="ficha-lista">
                  {r.ultimas.map((x) => (
                    <li key={x._id}>
                      <Link href={`/donaciones/${x._id}`}>{fecha(x.fecha)}</Link>
                      <span>{x.pesoKg ? `${num(x.pesoKg)} kg` : etiqueta(x.punto)}</span>
                      <Estado valor={x.estado} />
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {r.convenios.length ? (
              <>
                <h3>Convenios</h3>
                <ul className="ficha-lista">
                  {r.convenios.map((c) => (
                    <li key={c._id}>
                      <span>Versión {c.version}</span>
                      <span>{c.vigencia?.hasta ? `hasta ${fecha(c.vigencia.hasta)}` : ''}</span>
                      <Estado valor={c.estado} />
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            <div className="ficha-botones">
              {filtrar ? (
                <button type="button" className="boton" onClick={() => filtrar(d._id)}>
                  Ver solo sus donaciones
                </button>
              ) : (
                <Link className="boton" href={`/donaciones?donanteId=${d._id}`}>
                  Ver sus donaciones
                </Link>
              )}
            </div>
          </div>
        ) : null}
      </aside>
    </>
  );
}

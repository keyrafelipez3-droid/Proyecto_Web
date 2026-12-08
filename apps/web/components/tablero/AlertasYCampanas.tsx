'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, CircleAlert, Info, Megaphone, TriangleAlert } from 'lucide-react';
import { api } from '@/lib/api';
import { fecha, num } from '@/lib/formato';

interface Alerta {
  nivel: 'peligro' | 'atencion' | 'info';
  texto: string;
  enlace: string;
}

interface Campana {
  _id: string;
  nombre: string;
  lugar: string;
  metaKg: number;
  kgRecibidos: number;
  donaciones: number;
  fechaFin: string | null;
  diasRestantes: number | null;
}

const ICONO = { peligro: CircleAlert, atencion: TriangleAlert, info: Info };

export function AlertasYCampanas() {
  const [datos, setDatos] = useState<{ alertas: Alerta[]; campanas: Campana[] } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api<{ alertas: Alerta[]; campanas: Campana[] }>('/informes/alertas', { signal: controller.signal })
      .then(setDatos)
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, []);

  if (!datos) return error ? (
    <div className="aviso-info" role="status">No se pudieron consultar las alertas. Revisa <Link href="/lotes">Lotes</Link> y <Link href="/solicitudes">Solicitudes</Link>.</div>
  ) : null;

  return (
    <>
      {datos.alertas.length > 0 ? (
        <section className="alertas" aria-label="Alertas">
          {datos.alertas.map((a) => {
            const Icono = ICONO[a.nivel];
            return (
              <Link key={a.texto} href={a.enlace} className={`alerta alerta-${a.nivel}`}>
                <Icono aria-hidden size={20} />
                <span>{a.texto}</span>
                <ArrowRight aria-hidden size={16} className="alerta-flecha" />
              </Link>
            );
          })}
        </section>
      ) : (
        <div className="alerta alerta-ok" role="status">
          <Info aria-hidden size={20} />
          <span>Todo en orden: no hay lotes por vencer ni solicitudes urgentes.</span>
        </div>
      )}

      {datos.campanas.length > 0 ? (
        <section className="campanas" aria-label="Campañas de acopio">
          {datos.campanas.map((c) => {
            const porcentaje = c.metaKg > 0 ? Math.min(100, Math.round((c.kgRecibidos / c.metaKg) * 100)) : 0;
            return (
              <article key={c._id} className="panel campana">
                <div className="campana-cabecera">
                  <span className="campana-icono" aria-hidden>
                    <Megaphone size={20} />
                  </span>
                  <div>
                    <h2>{c.nombre}</h2>
                    <p className="ayuda">
                      {c.lugar}
                      {c.fechaFin ? ` · hasta el ${fecha(c.fechaFin)}` : ''}
                      {c.diasRestantes !== null ? (c.diasRestantes >= 0 ? ` · faltan ${c.diasRestantes} días` : ' · terminada') : ''}
                    </p>
                  </div>
                  <strong className="campana-porcentaje">{porcentaje}%</strong>
                </div>
                <div
                  className="avance-barra grande"
                  role="progressbar"
                  aria-valuenow={porcentaje}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Avance de ${c.nombre}`}
                >
                  <span style={{ width: `${porcentaje}%` }} />
                </div>
                <p className="ayuda">
                  {num(c.kgRecibidos)} de {num(c.metaKg)} kg · {num(c.donaciones)} donación(es)
                </p>
              </article>
            );
          })}
        </section>
      ) : null}
    </>
  );
}

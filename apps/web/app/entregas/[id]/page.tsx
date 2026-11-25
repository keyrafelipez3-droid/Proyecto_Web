'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { etiqueta, fecha, num, ref } from '@/lib/formato';

/** Comprobante de entrega imprimible (acta para firmar). */
export default function ComprobantePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [e, setE] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/entregas/${id}`).then(setE).catch((err) => setError(err.message));
  }, [id]);

  if (error) return <div className="error">{error}</div>;
  if (!e) return <p className="ayuda">Cargando comprobante…</p>;

  const s = e.solicitudId;
  const beneficiario = s?.organizacionId
    ? `${ref(s.organizacionId)} (${etiqueta(s.organizacionId.tipo)}, ${s.organizacionId.zona ?? ''})`
    : s?.emergenciaId
      ? `Emergencia por ${etiqueta(s.emergenciaId.tipo).toLowerCase()} en ${s.emergenciaId.zona}`
      : '—';

  return (
    <div className="pagina">
      <div className="no-imprimir barra">
        <Link href="/entregas" className="boton secundario">
          ← Volver
        </Link>
        <button className="boton" onClick={() => window.print()}>
          Imprimir comprobante
        </button>
      </div>

      <article className="comprobante">
        <header className="comprobante-cabecera">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/jucumari.svg" alt="" width={84} height={84} />
          <div>
            <h1>Banco de Alimentos de Bolivia</h1>
            <p>Comprobante de entrega de alimentos</p>
          </div>
          <div className="comprobante-numero">
            <span>N.º</span>
            <strong>{e.codigo}</strong>
            <span>{fecha(e.fecha)}</span>
          </div>
        </header>

        <dl className="comprobante-datos">
          <div>
            <dt>Beneficiario</dt>
            <dd>{beneficiario}</dd>
          </div>
          <div>
            <dt>Recibido por</dt>
            <dd>
              {e.recibidoPor?.nombre}
              {e.recibidoPor?.ci ? ` · CI ${e.recibidoPor.ci}` : ''}
              {e.recibidoPor?.telefono ? ` · Tel. ${e.recibidoPor.telefono}` : ''}
            </dd>
          </div>
          <div>
            <dt>Personas beneficiadas</dt>
            <dd>{num(e.personas)}</dd>
          </div>
          <div>
            <dt>Entregado por</dt>
            <dd>{ref(e.responsableId)}</dd>
          </div>
        </dl>

        <table className="tabla">
          <thead>
            <tr>
              <th>#</th>
              <th>Producto</th>
              <th>Lote</th>
              <th>Vence</th>
              <th className="num">Cantidad</th>
            </tr>
          </thead>
          <tbody>
            {e.items.map((i: any, k: number) => (
              <tr key={k}>
                <td>{k + 1}</td>
                <td>{ref(i.productoId)}</td>
                <td className="nowrap">{i.loteId?.codigo}</td>
                <td>{fecha(i.loteId?.vencimiento)}</td>
                <td className="num">
                  {num(i.cantidad)} {i.productoId?.unidad}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {e.observaciones ? <p className="comprobante-obs">Observaciones: {e.observaciones}</p> : null}

        <div className="firmas">
          <div>
            <span />
            Entregué conforme
            <small>{ref(e.responsableId)}</small>
          </div>
          <div>
            <span />
            Recibí conforme
            <small>{e.recibidoPor?.nombre}</small>
          </div>
        </div>
        <p className="comprobante-pie">
          Los alimentos entregados son donados y no pueden ser vendidos. Documento generado por el sistema de trazabilidad del
          Banco de Alimentos de Bolivia.
        </p>
      </article>
    </div>
  );
}

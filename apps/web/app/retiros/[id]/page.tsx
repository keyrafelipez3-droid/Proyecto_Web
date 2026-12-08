'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Estado } from '@/components/ui/Estado';
import { etiqueta, fecha, fechaHora, num } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';

/** Teléfono boliviano de 8 dígitos → enlace de WhatsApp con el mensaje listo. */
const whatsapp = (tel: string | undefined, texto: string) => {
  const d = String(tel ?? '').replace(/\D/g, '');
  if (d.length < 8) return null;
  return `https://wa.me/${d.length === 8 ? `591${d}` : d}?text=${encodeURIComponent(texto)}`;
};

export default function RetiroPage() {
  const { id } = useParams<{ id: string }>();
  const { usuario } = useSesion();
  const [r, setR] = useState<any>(null);
  const [error, setError] = useState('');
  const [obs, setObs] = useState('');
  const gestiona = usuario?.rol === 'administrador' || usuario?.rol === 'coordinador';

  const cargar = useCallback(() => {
    api(`/retiros/${id}`).then(setR).catch((e) => setError(e.message));
  }, [id]);
  useEffect(cargar, [cargar]);

  const avisada = async (entregaId: string) => {
    const nota = window.prompt('¿Cómo se avisó? (opcional, ej. "llamada a la responsable")') ?? undefined;
    try {
      await api(`/retiros/${id}/entregas/${entregaId}/avisada`, { method: 'PATCH', body: nota ? { nota } : {} });
      cargar();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const cerrar = async (cierre: 'merma' | 'liberado') => {
    setError('');
    try {
      await api(`/retiros/${id}/cerrar`, { method: 'PATCH', body: { cierre, observaciones: obs || undefined } });
      cargar();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (!r) return <div className="pagina">{error ? <div className="error">{error}</div> : 'Cargando…'}</div>;
  const faltan = r.entregas.filter((e: any) => !e.avisadaEn).length;
  const mensaje = `Banco de Alimentos – URGENTE: retiro de ${r.producto}${r.loteFabricante ? ` lote ${r.loteFabricante}` : ''}. Motivo: ${r.motivo}. Por favor separen ese producto, no lo repartan ni consuman, y respondan este mensaje.`;

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>
            Retiro {r.codigo} <Estado valor={r.estado} />
          </h1>
          <p className="descripcion">
            {r.producto}
            {r.loteFabricante ? ` · lote ${r.loteFabricante}` : ' · todos los lotes'}
            {r.vencimiento ? ` · fecha ${fecha(r.vencimiento)}` : ''} · aviso de {r.origenAviso === 'senasag' ? 'SENASAG' : etiqueta(r.origenAviso)}. {r.motivo}
          </p>
        </div>
        <Link className="boton secundario" href="/retiros">
          Volver
        </Link>
      </header>
      {r.documentoId?.url ? (
        <p>
          <a href={r.documentoId.url} target="_blank" rel="noreferrer">
            Ver comunicado
          </a>
        </p>
      ) : null}
      {error ? <div className="error">{error}</div> : null}

      <section className="panel">
        <h2>Lotes bloqueados en bodega</h2>
        <table className="tabla">
          <thead>
            <tr>
              <th>Lote</th>
              <th>Lote fabricante</th>
              <th>Fecha</th>
              <th>Ubicación</th>
              <th className="num">Retenido</th>
            </tr>
          </thead>
          <tbody>
            {r.lotes.map((l: any) => (
              <tr key={l.loteId}>
                <td>
                  <Link href={`/lotes/${l.loteId}`}>{l.codigo}</Link>
                </td>
                <td>{l.loteFabricante ?? '—'}</td>
                <td>{fecha(l.vencimiento)}</td>
                <td>{l.ubicacion ?? '—'}</td>
                <td className="num">{num(l.disponible)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel separado">
        <h2>Entregas a avisar {faltan ? `(faltan ${faltan})` : '(todas avisadas)'}</h2>
        {r.entregas.length === 0 ? <p className="vacio">El producto no llegó a ninguna organización.</p> : null}
        <table className="tabla">
          <thead>
            <tr>
              <th>Entrega</th>
              <th>Fecha</th>
              <th>Organización</th>
              <th>Contacto</th>
              <th className="num">Cantidad</th>
              <th>Aviso</th>
            </tr>
          </thead>
          <tbody>
            {r.entregas.map((e: any) => {
              const wa = whatsapp(e.telefono, mensaje);
              return (
                <tr key={e.entregaId}>
                  <td>{e.codigo}</td>
                  <td>{fecha(e.fecha)}</td>
                  <td>{e.beneficiario}</td>
                  <td>
                    {e.contacto ?? '—'} {e.telefono ? `· ${e.telefono}` : ''}
                  </td>
                  <td className="num">{num(e.cantidad)}</td>
                  <td>
                    {e.avisadaEn ? (
                      <span>
                        ✓ {fechaHora(e.avisadaEn)} {e.avisadaPor ? `por ${e.avisadaPor}` : ''} {e.nota ? `· ${e.nota}` : ''}
                      </span>
                    ) : r.estado === 'abierto' ? (
                      <span className="fila-acciones">
                        {wa ? (
                          <a className="boton-texto fuerte" href={wa} target="_blank" rel="noreferrer">
                            WhatsApp
                          </a>
                        ) : null}
                        <button className="boton-texto" onClick={() => avisada(e.entregaId)}>
                          Marcar avisada
                        </button>
                      </span>
                    ) : (
                      'No avisada'
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {r.estado === 'abierto' && gestiona ? (
        <section className="panel separado">
          <h2>Cerrar el retiro</h2>
          <p className="ayuda">“Dar de baja” registra lo retenido como merma (se desecha). “Liberar” es para una falsa alarma: los lotes vuelven a estar disponibles.</p>
          <label className="campo">
            <span className="campo-etiqueta">Observaciones</span>
            <textarea rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ej. Se desechó en presencia de SENASAG, acta N.º…" />
          </label>
          <div className="fila-acciones">
            <button className="boton peligro" disabled={faltan > 0} title={faltan ? 'Primero avisa a todas las organizaciones' : undefined} onClick={() => cerrar('merma')}>
              Dar de baja lo retenido
            </button>
            <button className="boton secundario" onClick={() => cerrar('liberado')}>
              Liberar (falsa alarma)
            </button>
          </div>
        </section>
      ) : null}
      {r.estado === 'cerrado' ? (
        <p className="ayuda separado">
          Cerrado el {fechaHora(r.fechaCierre)}: {r.cierre === 'merma' ? 'se dio de baja lo retenido' : 'se liberaron los lotes'}. {r.observacionesCierre}
        </p>
      ) : null}
    </div>
  );
}

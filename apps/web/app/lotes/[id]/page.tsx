'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowLeftRight, CircleCheck, CircleAlert, PackageCheck, PackageOpen, ShoppingCart, TrendingDown, TrendingUp } from 'lucide-react';
import { api } from '@/lib/api';
import { etiqueta, fecha, num, ref } from '@/lib/formato';

interface Historia {
  lote: any;
  origen: any;
  movimientos: any[];
  entregas: any[];
  cuadra: boolean;
  sumaMovimientos: number;
}

const ICONO_MOV: Record<string, typeof TrendingUp> = {
  entrada: TrendingUp,
  salida: TrendingDown,
  merma: TrendingDown,
  ajuste: ArrowLeftRight,
  traslado: ArrowLeftRight,
};

const efecto = (m: { tipo: string; cantidad: number }) =>
  m.tipo === 'salida' || m.tipo === 'merma' ? -m.cantidad : m.cantidad;

const fechaHora = (v: string) => new Date(v).toLocaleString('es-BO', { timeZone: 'America/La_Paz', dateStyle: 'medium', timeStyle: 'short' });

export default function HistoriaLotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [h, setH] = useState<Historia | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Historia>(`/lotes/${id}/historia`).then(setH).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="error">{error}</div>;
  if (!h) return <p className="ayuda">Cargando la historia del lote…</p>;

  const { lote, origen } = h;
  const unidad = lote.productoId?.unidad ?? '';
  const usado = Math.max(0, lote.cantidad - lote.disponible);
  const porcentaje = lote.cantidad > 0 ? Math.round((usado / lote.cantidad) * 100) : 0;
  const personas = h.entregas.reduce((s, e) => s + (e.personas ?? 0), 0);

  return (
    <div className="pagina">
      <Link href="/lotes" className="boton-texto con-icono volver">
        <ArrowLeft aria-hidden size={16} />
        Volver a lotes
      </Link>

      <header className="pagina-cabecera">
        <div>
          <p className="sobretitulo">Lote {lote.codigo}</p>
          <h1>{ref(lote.productoId)}</h1>
          <p className="descripcion">
            En {ref(lote.ubicacionId)} ·{' '}
            {lote.vencimiento
              ? `${lote.tipoFecha === 'consumo_preferente' ? 'consumir preferentemente antes del' : 'vence el'} ${fecha(lote.vencimiento)}`
              : 'sin fecha de vencimiento'}
            {lote.loteFabricante ? ` · lote del fabricante ${lote.loteFabricante}` : ''}
            {typeof lote.temperaturaRecepcion === 'number' ? ` · llegó a ${lote.temperaturaRecepcion} °C` : ''}
          </p>
          {lote.retenido ? (
            <p className="error">
              Lote retenido por un retiro de producto: no se puede entregar.{' '}
              {lote.retiroId ? <Link href={`/retiros/${lote.retiroId}`}>Ver el retiro</Link> : null}
            </p>
          ) : null}
          <Link className="boton-texto fuerte" href={`/lotes/etiquetas?ids=${lote._id}`}>
            Imprimir etiqueta con QR
          </Link>
        </div>
        <span className={`sello ${h.cuadra ? 'sello-ok' : 'sello-error'}`}>
          {h.cuadra ? <CircleCheck aria-hidden size={18} /> : <CircleAlert aria-hidden size={18} />}
          {h.cuadra ? 'Inventario cuadra' : `No cuadra (movimientos: ${num(h.sumaMovimientos)})`}
        </span>
      </header>

      <div className="tarjetas">
        <div className="tarjeta">
          <span className="tarjeta-valor">
            {num(lote.cantidad)} {unidad}
          </span>
          <span className="tarjeta-titulo">Cantidad inicial</span>
        </div>
        <div className="tarjeta">
          <span className="tarjeta-valor">
            {num(lote.disponible)} {unidad}
          </span>
          <span className="tarjeta-titulo">Disponible</span>
        </div>
        <div className="tarjeta">
          <span className="tarjeta-valor">{num(h.entregas.length)}</span>
          <span className="tarjeta-titulo">Entregas</span>
        </div>
        <div className="tarjeta">
          <span className="tarjeta-valor">{num(personas)}</span>
          <span className="tarjeta-titulo">Personas alcanzadas</span>
        </div>
      </div>

      <div className="avance-lote" aria-label={`Se usó el ${porcentaje}% del lote`}>
        <div className="avance-barra">
          <span style={{ width: `${porcentaje}%` }} />
        </div>
        <span className="ayuda">
          {porcentaje}% del lote ya salió de la bodega ({num(usado)} de {num(lote.cantidad)} {unidad})
        </span>
      </div>

      <section className="panel">
        <h2>Recorrido del alimento</h2>
        <ol className="linea-tiempo">
          {origen ? (
            <li className="hito hito-origen">
              <span className="hito-icono" aria-hidden>
                {origen.tipo === 'donacion' ? <PackageOpen size={18} /> : <ShoppingCart size={18} />}
              </span>
              <div>
                <strong>{origen.tipo === 'donacion' ? `Donado por ${origen.donante}` : `Comprado a ${origen.proveedor}`}</strong>
                <span className="ayuda">
                  {fecha(origen.fecha)}
                  {origen.tipo === 'donacion'
                    ? ` · ${etiqueta(origen.punto)}${origen.recibio ? ` · recibió ${origen.recibio}` : ''}${origen.pesoKg ? ` · ${num(origen.pesoKg)} kg en total` : ''}`
                    : ''}
                </span>
              </div>
            </li>
          ) : null}
          {h.movimientos.map((m) => {
            const Icono = ICONO_MOV[m.tipo] ?? ArrowLeftRight;
            return (
              <li key={m._id} className={`hito hito-${m.tipo}`}>
                <span className="hito-icono" aria-hidden>
                  <Icono size={18} />
                </span>
                <div>
                  <strong>
                    {etiqueta(m.tipo)}{' '}
                    {m.tipo === 'traslado'
                      ? `de ${ref(m.ubicacionOrigenId)} a ${ref(m.ubicacionDestinoId)}`
                      : `${efecto(m) < 0 ? '−' : '+'}${num(Math.abs(efecto(m)))} ${unidad}`}
                  </strong>
                  <span className="ayuda">
                    {fechaHora(m.fecha)}
                    {m.responsableId ? ` · ${ref(m.responsableId)}` : ''}
                    {m.motivo ? ` · ${m.motivo}` : ''}
                  </span>
                </div>
              </li>
            );
          })}
          {h.entregas.map((e) => (
            <li key={e._id} className="hito hito-entrega">
              <span className="hito-icono" aria-hidden>
                <PackageCheck size={18} />
              </span>
              <div>
                <strong>
                  Entregado a {e.beneficiario}: {num(e.cantidad)} {unidad}
                </strong>
                <span className="ayuda">
                  {fecha(e.fecha)} · {num(e.personas)} personas ·{' '}
                  <Link href={`/entregas/${e._id}`}>comprobante {e.codigo}</Link>
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

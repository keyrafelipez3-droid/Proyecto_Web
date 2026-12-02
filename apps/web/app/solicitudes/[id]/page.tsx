'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CircleCheck, CircleX, ClipboardList, PackageCheck } from 'lucide-react';
import { api } from '@/lib/api';
import { useSesion } from '@/lib/sesion';
import { etiqueta, fecha, fechaHora, num, ref } from '@/lib/formato';

const COLOR_ESTADO: Record<string, string> = {
  pendiente: 'atencion',
  aprobada: 'info',
  parcial: 'info',
  entregada: 'ok',
  rechazada: 'peligro',
  cancelada: 'neutro',
};

const COLOR_PRIORIDAD: Record<string, string> = { urgente: 'peligro', alta: 'atencion', media: 'info', baja: 'neutro' };

const porProducto = (items: any[]) => {
  const suma = new Map<string, { nombre: string; unidad: string; cantidad: number }>();
  for (const i of items) {
    const clave = i.productoId?._id ?? '';
    const actual = suma.get(clave) ?? { nombre: ref(i.productoId), unidad: i.productoId?.unidad ?? '', cantidad: 0 };
    actual.cantidad += i.cantidad ?? 0;
    suma.set(clave, actual);
  }
  return [...suma.values()].map((p) => `${p.nombre} ${num(p.cantidad)} ${p.unidad}`).join(', ');
};

export default function DetalleSolicitudPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { usuario } = useSesion();
  const [s, setS] = useState<any>(null);
  const [entregas, setEntregas] = useState<any[]>([]);
  const [error, setError] = useState('');
  const veEntregas = !!usuario && usuario.rol !== 'organizacion';

  useEffect(() => {
    api<any>(`/solicitudes/${id}`).then(setS).catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    if (!veEntregas) return;
    api<{ data: any[] }>(`/entregas?solicitudId=${id}&limit=100&orden=fecha&dir=asc`)
      .then((r) => setEntregas(r.data))
      .catch((e) => setError(e.message));
  }, [id, veEntregas]);

  if (error) return <div className="error">{error}</div>;
  if (!s) return <p className="ayuda">Cargando la solicitud…</p>;

  const solicitante = s.organizacionId
    ? ref(s.organizacionId)
    : s.emergenciaId
      ? `Emergencia: ${etiqueta(s.emergenciaId.tipo)} · ${s.emergenciaId.zona}`
      : '—';
  const productos: any[] = s.productos ?? [];
  const pedido = productos.reduce((t, p) => t + (p.cantidad ?? 0), 0);
  const entregado = productos.reduce((t, p) => t + (p.entregado ?? 0), 0);
  const porcentaje = pedido > 0 ? Math.round((entregado / pedido) * 100) : 0;
  const personas = entregas.reduce((t, e) => t + (e.personas ?? 0), 0);
  const revisada = !['pendiente', 'cancelada'].includes(s.estado);

  return (
    <div className="pagina">
      <Link href="/solicitudes" className="boton-texto con-icono volver">
        <ArrowLeft aria-hidden size={16} />
        Volver a solicitudes
      </Link>

      <header className="pagina-cabecera">
        <div>
          <p className="sobretitulo">Solicitud del {fecha(s.createdAt)}</p>
          <h1>{solicitante}</h1>
          <p className="descripcion">
            Prioridad <span className={`estado estado-${COLOR_PRIORIDAD[s.prioridad] ?? 'neutro'}`}>{etiqueta(s.prioridad)}</span>
            {s.fechaRequerida ? ` · se necesita para el ${fecha(s.fechaRequerida)}` : ''}
          </p>
        </div>
        <span className={`estado estado-${COLOR_ESTADO[s.estado] ?? 'neutro'}`}>{etiqueta(s.estado)}</span>
      </header>

      <div className="tarjetas">
        <div className="tarjeta">
          <span className="tarjeta-valor">{num(productos.length)}</span>
          <span className="tarjeta-titulo">Productos pedidos</span>
        </div>
        <div className="tarjeta">
          <span className="tarjeta-valor">{porcentaje}%</span>
          <span className="tarjeta-titulo">Entregado</span>
        </div>
        {veEntregas ? (
          <>
            <div className="tarjeta">
              <span className="tarjeta-valor">{num(entregas.length)}</span>
              <span className="tarjeta-titulo">Entregas</span>
            </div>
            <div className="tarjeta">
              <span className="tarjeta-valor">{num(personas)}</span>
              <span className="tarjeta-titulo">Personas alcanzadas</span>
            </div>
          </>
        ) : null}
      </div>

      <div className="avance-lote" aria-label={`Se entregó el ${porcentaje}% de lo pedido`}>
        <div className="avance-barra">
          <span style={{ width: `${porcentaje}%` }} />
        </div>
        <span className="ayuda">{porcentaje}% de lo pedido ya fue entregado</span>
      </div>

      <section className="panel">
        <h2>Productos</h2>
        <div className="tabla-contenedor">
          <table className="tabla compacta">
            <thead>
              <tr>
                <th>Producto</th>
                <th className="num">Pedido</th>
                <th className="num">Entregado</th>
                <th className="num">Falta</th>
              </tr>
            </thead>
            <tbody>
              {productos.map((p) => (
                <tr key={p.productoId?._id}>
                  <td>{ref(p.productoId)}</td>
                  <td className="num">
                    {num(p.cantidad)} {p.productoId?.unidad}
                  </td>
                  <td className="num">
                    {num(p.entregado)} {p.productoId?.unidad}
                  </td>
                  <td className="num">
                    {num(Math.max(0, p.cantidad - p.entregado))} {p.productoId?.unidad}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Recorrido</h2>
        <ol className="linea-tiempo">
          <li className="hito hito-origen">
            <span className="hito-icono" aria-hidden>
              <ClipboardList size={18} />
            </span>
            <div>
              <strong>Pedida{s.solicitadoPor ? ` por ${ref(s.solicitadoPor)}` : ''}</strong>
              <span className="ayuda">
                {fechaHora(s.createdAt)}
                {s.observaciones ? ` · ${s.observaciones}` : ''}
              </span>
            </div>
          </li>
          {revisada ? (
            <li className={`hito ${s.estado === 'rechazada' ? 'hito-merma' : 'hito-entrada'}`}>
              <span className="hito-icono" aria-hidden>
                {s.estado === 'rechazada' ? <CircleX size={18} /> : <CircleCheck size={18} />}
              </span>
              <div>
                <strong>{s.estado === 'rechazada' ? 'Rechazada' : 'Aprobada'}</strong>
                <span className="ayuda">{s.motivoRechazo ? s.motivoRechazo : 'Lista para entregar desde el inventario'}</span>
              </div>
            </li>
          ) : null}
          {s.estado === 'cancelada' ? (
            <li className="hito hito-merma">
              <span className="hito-icono" aria-hidden>
                <CircleX size={18} />
              </span>
              <div>
                <strong>Cancelada</strong>
                <span className="ayuda">{fechaHora(s.updatedAt)}</span>
              </div>
            </li>
          ) : null}
          {entregas.map((e) => (
            <li key={e._id} className="hito hito-entrega">
              <span className="hito-icono" aria-hidden>
                <PackageCheck size={18} />
              </span>
              <div>
                <strong>Entregado a {e.recibidoPor?.nombre}</strong>
                <span className="ayuda">
                  {fecha(e.fecha)} · {num(e.personas)} personas ·{' '}
                  {porProducto(e.items ?? [])} ·{' '}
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

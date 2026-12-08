'use client';

import Link from 'next/link';
import { CrudPage, Registro } from '@/components/ui/CrudPage';
import type { Campo } from '@/components/ui/campos';
import { etiqueta, fecha, num, ref } from '@/lib/formato';
import { hoy } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';
import { api } from '@/lib/api';
import { PATRONES } from '@/lib/validacion';

const camposProductos: Campo = {
  clave: 'productos',
  etiqueta: 'Productos que se piden',
  tipo: 'lista',
  minimo: 1,
  subcampos: [
    { clave: 'productoId', etiqueta: 'Producto', tipo: 'ref', endpoint: '/productos?activo=true', requerido: true },
    { clave: 'cantidad', etiqueta: 'Cantidad', tipo: 'number', positivo: true, requerido: true },
  ],
};

const camposEntrega: Campo[] = [
  { clave: 'recibidoPor.nombre', etiqueta: 'Recibe (nombre completo)', tipo: 'text', requerido: true, patron: PATRONES.nombre },
  { clave: 'recibidoPor.ci', etiqueta: 'CI de quien recibe', tipo: 'text', patron: PATRONES.nitCi },
  { clave: 'recibidoPor.telefono', etiqueta: 'Teléfono', tipo: 'text', patron: PATRONES.telefono },
  { clave: 'personas', etiqueta: 'Personas beneficiadas', tipo: 'number', min: 0, entero: true, requerido: true },
  { clave: 'fecha', etiqueta: 'Fecha de entrega', tipo: 'date', requerido: true, noFutura: true },
  {
    clave: 'items',
    etiqueta: 'Qué se entrega (vacío = todo lo que falta)',
    tipo: 'lista',
    ayuda: 'Los lotes se eligen solos: primero los que vencen antes. Los vencidos no se entregan.',
    subcampos: [
      { clave: 'productoId', etiqueta: 'Producto', tipo: 'ref', endpoint: '/productos?activo=true', requerido: true },
      { clave: 'cantidad', etiqueta: 'Cantidad', tipo: 'number', positivo: true, requerido: true },
    ],
  },
  { clave: 'comprobanteId', etiqueta: 'Foto del acta firmada', tipo: 'archivo', tabla: 'entregas', aceptar: '.jpg,.jpeg,.png,.pdf' },
  { clave: 'observaciones', etiqueta: 'Observaciones', tipo: 'textarea', maxLargo: 500 },
];

const solicitante = (r: Registro) =>
  r.organizacionId
    ? ref(r.organizacionId)
    : r.emergenciaId
      ? `Emergencia: ${etiqueta(r.emergenciaId.tipo)} · ${r.emergenciaId.zona}`
      : '—';


export default function SolicitudesPage() {
  const { usuario } = useSesion();
  const esOrganizacion = usuario?.rol === 'organizacion';
  const gestiona = usuario?.rol === 'administrador' || usuario?.rol === 'coordinador';
  const entrega = gestiona || usuario?.rol === 'voluntario';

  const campos: Campo[] = [
    ...(esOrganizacion
      ? []
      : ([
          { clave: 'organizacionId', etiqueta: 'Organización (verificada)', tipo: 'ref', endpoint: '/organizaciones?estado=verificada' },
          {
            clave: 'emergenciaId',
            etiqueta: 'o Emergencia (activa)',
            tipo: 'ref',
            endpoint: '/emergencias?estado=activa',
            mostrar: (e: any) => `${etiqueta(e.tipo)} · ${e.zona}`,
          },
        ] as Campo[])),
    camposProductos,
    { clave: 'prioridad', etiqueta: 'Prioridad', tipo: 'select', opciones: ['baja', 'media', 'alta', 'urgente'] },
    { clave: 'fechaRequerida', etiqueta: 'Se necesita para', tipo: 'date' },
    { clave: 'observaciones', etiqueta: 'Observaciones', tipo: 'textarea', maxLargo: 500 },
  ];

  return (
    <CrudPage
      titulo="Solicitudes"
      descripcion={
        esOrganizacion
          ? 'Pide alimentos para tu organización. El Banco revisa cada solicitud y te avisa cuando está lista.'
          : 'Pedidos de organizaciones verificadas y de emergencias. Se aprueban y luego se entregan desde el inventario.'
      }
      endpoint="/solicitudes"
      singular="solicitud"
      filtro={{ clave: 'estado', opciones: ['pendiente', 'aprobada', 'parcial', 'entregada', 'rechazada', 'cancelada'] }}
      inicial={{ prioridad: 'media', productos: [{}] }}
      puedeCrear={gestiona || esOrganizacion}
      puedeEditar={(r) => r.estado === 'pendiente' && (gestiona || esOrganizacion)}
      puedeDesactivar={(r) => ['pendiente', 'aprobada'].includes(r.estado) && (gestiona || esOrganizacion)}
      textoDesactivar="Cancelar"
      validar={(v, modo): Record<string, string> => {
        if (modo === 'crear' && !esOrganizacion) {
          if (!v.organizacionId && !v.emergenciaId) return { organizacionId: 'Elige una organización o una emergencia' };
          if (v.organizacionId && v.emergenciaId) return { emergenciaId: 'Elige solo una: organización o emergencia' };
        }
        const ids = ((v.productos as any[]) ?? []).map((p) => p.productoId).filter(Boolean);
        if (new Set(ids).size !== ids.length) return { productos: 'Hay un producto repetido: súmalo en una sola fila' };
        if (v.fechaRequerida && String(v.fechaRequerida) < hoy()) return { fechaRequerida: 'La fecha no puede ser pasada' };
        return {};
      }}
      columnas={[
        { clave: 'createdAt', ordenable: true, titulo: 'Fecha', render: (r) => fecha(r.createdAt) },
        { clave: 'solicitante', titulo: 'Solicitante', render: solicitante },
        {
          clave: 'productos',
          titulo: 'Productos (entregado / pedido)',
          render: (r) =>
            r.productos?.map((p: any) => (
              <div key={p.productoId?._id} className="nowrap">
                {ref(p.productoId)}: {num(p.entregado)} / {num(p.cantidad)} {p.productoId?.unidad}
              </div>
            )),
        },
        {
          clave: 'prioridad',
          titulo: 'Prioridad',
          render: (r) => <span className={`estado estado-${{ urgente: 'peligro', alta: 'atencion', media: 'info', baja: 'neutro' }[r.prioridad as string] ?? 'neutro'}`}>{etiqueta(r.prioridad)}</span>,
        },
        { clave: 'fechaRequerida', ordenable: true, titulo: 'Para', render: (r) => fecha(r.fechaRequerida) },
        { clave: 'estado', ordenable: true, titulo: 'Estado', render: (r) => (
          <>
            <span className={`estado estado-${{ pendiente: 'atencion', aprobada: 'info', parcial: 'info', entregada: 'ok', rechazada: 'peligro', cancelada: 'neutro' }[r.estado as string] ?? 'neutro'}`}>{etiqueta(r.estado)}</span>
            {r.motivoRechazo ? <div className="ayuda">{r.motivoRechazo}</div> : null}
          </>
        ) },
      ]}
      campos={campos}
      acciones={(r, ctx) => (
        <>
          <Link className="boton-texto" href={`/solicitudes/${r._id}`}>
            Ver
          </Link>
          {gestiona && r.estado === 'pendiente' ? (
            <>
              <button
                className="boton-texto fuerte"
                onClick={async () => {
                  try {
                    await api(`/solicitudes/${r._id}/aprobar`, { method: 'PATCH' });
                    ctx.avisar('Solicitud aprobada');
                    ctx.recargar();
                  } catch (e) {
                    ctx.avisar((e as Error).message);
                  }
                }}
              >
                Aprobar
              </button>
              <button
                className="boton-texto peligro"
                onClick={() =>
                  ctx.abrir({
                    titulo: `Rechazar solicitud de ${solicitante(r)}`,
                    url: `/solicitudes/${r._id}/rechazar`,
                    metodo: 'PATCH',
                    campos: [{ clave: 'motivo', etiqueta: 'Motivo del rechazo', tipo: 'textarea', requerido: true, maxLargo: 300 }],
                    validar: (v): Record<string, string> => (String(v.motivo ?? '').trim().length < 5 ? { motivo: 'Explica el motivo (al menos 5 caracteres)' } : {}),
                  })
                }
              >
                Rechazar
              </button>
            </>
          ) : null}
          {entrega && ['aprobada', 'parcial'].includes(r.estado) ? (
            <button
              className="boton-texto fuerte"
              onClick={() =>
                ctx.abrir({
                  titulo: `Entregar a ${solicitante(r)}`,
                  url: '/entregas',
                  metodo: 'POST',
                  campos: camposEntrega,
                  valores: { fecha: hoy(), personas: r.organizacionId?.personasAtendidas ?? r.emergenciaId?.afectados ?? 0, items: [] },
                  preparar: (v) => ({ ...v, solicitudId: r._id }),
                  pasos: [
                    { titulo: 'Quién recibe', campos: ['recibidoPor.nombre', 'recibidoPor.ci', 'recibidoPor.telefono', 'personas', 'fecha'] },
                    { titulo: 'Qué se entrega', campos: ['items'] },
                    { titulo: 'Acta', campos: ['comprobanteId', 'observaciones'] },
                  ],
                })
              }
            >
              Entregar
            </button>
          ) : null}
        </>
      )}
    />
  );
}

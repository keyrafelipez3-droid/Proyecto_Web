'use client';

import Link from 'next/link';
import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, num, ref } from '@/lib/formato';
import { validarMovimiento } from '@/lib/reglas-movimiento';

export default function MovimientosPage() {
  return (
    <CrudPage
      titulo="Movimientos"
      descripcion="Historial de entradas, salidas, traslados, ajustes y mermas. Nunca se editan ni se borran."
      endpoint="/movimientos"
      singular="movimiento"
      puedeEditar={false}
      puedeDesactivar={false}
      filtro={{ clave: 'tipo', opciones: ['entrada', 'salida', 'traslado', 'ajuste', 'merma'] }}
      inicial={{ tipo: 'salida' }}
      columnas={[
        { clave: 'fecha', titulo: 'Fecha', render: (r) => new Date(r.fecha).toLocaleString('es-BO') },
        { clave: 'tipo', titulo: 'Tipo', render: (r) => <span className={`tipo-mov tipo-${r.tipo}`}>{etiqueta(r.tipo)}</span> },
        { clave: 'loteId', titulo: 'Lote', render: (r) => (r.loteId?._id ? <Link className="nowrap enlace-fuerte" href={`/lotes/${r.loteId._id}`}>{r.loteId.codigo}</Link> : '—') },
        { clave: 'producto', titulo: 'Producto', render: (r) => ref(r.loteId?.productoId) },
        { clave: 'cantidad', titulo: 'Cantidad', render: (r) => num(r.cantidad) },
        { clave: 'destino', titulo: 'Destino', render: (r) => ref(r.ubicacionDestinoId) },
        { clave: 'motivo', titulo: 'Motivo' },
        { clave: 'responsableId', titulo: 'Responsable', render: (r) => ref(r.responsableId) },
      ]}
      validar={validarMovimiento}
      campos={[
        {
          clave: 'loteId',
          etiqueta: 'Lote',
          tipo: 'ref',
          endpoint: '/lotes?activo=true',
          mostrar: (l: any) => `${l.codigo} · ${l.productoId?.nombre ?? ''} (disp. ${l.disponible})`,
          requerido: true,
        },
        { clave: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: ['salida', 'traslado', 'ajuste', 'merma'], requerido: true },
        { clave: 'cantidad', etiqueta: 'Cantidad', tipo: 'number', ayuda: 'En ajuste puede ser negativa. En traslado se mueve el lote completo.' },
        { clave: 'ubicacionDestinoId', etiqueta: 'Destino (solo traslado)', tipo: 'ref', endpoint: '/ubicaciones?activo=true' },
        { clave: 'motivo', etiqueta: 'Motivo (obligatorio en ajuste y merma)', tipo: 'text' },
      ]}
    />
  );
}

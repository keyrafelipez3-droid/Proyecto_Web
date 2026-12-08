'use client';

import Link from 'next/link';
import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, fechaHora, num, ref } from '@/lib/formato';

export default function MovimientosPage() {
  return (
    <CrudPage
      titulo="Historial de movimientos"
      descripcion="Registro de auditoría: entradas por recepciones, salidas por entregas y ajustes, traslados o mermas por lote. Los movimientos no se editan ni se borran."
      endpoint="/movimientos"
      singular="movimiento"
      puedeCrear={false}
      busqueda={false}
      ordenamiento={false}
      encabezado={() => <p className="aviso-info">Para registrar un traslado, merma o ajuste, abre <Link href="/lotes">Lotes</Link> y elige el lote correspondiente. Las salidas por entrega se generan automáticamente desde Entregas.</p>}
      puedeEditar={false}
      puedeDesactivar={false}
      filtro={{ clave: 'tipo', opciones: ['entrada', 'salida', 'traslado', 'ajuste', 'merma'] }}
      columnas={[
        { clave: 'fecha', titulo: 'Fecha', render: (r) => fechaHora(r.fecha) },
        { clave: 'tipo', titulo: 'Tipo', render: (r) => <span className={`tipo-mov tipo-${r.tipo}`}>{etiqueta(r.tipo)}</span> },
        { clave: 'loteId', titulo: 'Lote', render: (r) => (r.loteId?._id ? <Link className="nowrap enlace-fuerte" href={`/lotes/${r.loteId._id}`}>{r.loteId.codigo}</Link> : '—') },
        { clave: 'producto', titulo: 'Producto', render: (r) => ref(r.loteId?.productoId) },
        { clave: 'cantidad', titulo: 'Cantidad', render: (r) => num(r.cantidad) },
        { clave: 'destino', titulo: 'Destino', render: (r) => ref(r.ubicacionDestinoId) },
        { clave: 'motivo', titulo: 'Motivo' },
        { clave: 'responsableId', titulo: 'Responsable', render: (r) => ref(r.responsableId) },
      ]}
    />
  );
}

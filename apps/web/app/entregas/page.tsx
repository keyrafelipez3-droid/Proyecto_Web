'use client';

import Link from 'next/link';
import { CrudPage, Registro } from '@/components/ui/CrudPage';
import { etiqueta, fecha, num, ref } from '@/lib/formato';

const beneficiario = (r: Registro) => {
  const s = r.solicitudId;
  if (s?.organizacionId) return ref(s.organizacionId);
  if (s?.emergenciaId) return `Emergencia: ${etiqueta(s.emergenciaId.tipo)} · ${s.emergenciaId.zona}`;
  return '—';
};

export default function EntregasPage() {
  return (
    <CrudPage
      titulo="Entregas"
      descripcion="Constancias de entregas ya realizadas. Para entregar alimentos, primero aprueba una Solicitud: la entrega descuenta stock y genera los movimientos de salida."
      endpoint="/entregas"
      singular="entrega"
      puedeCrear={false}
      puedeEditar={false}
      puedeDesactivar={false}
      columnas={[
        { clave: 'codigo', ordenable: true, titulo: 'Comprobante', render: (r) => <span className="nowrap">{r.codigo}</span> },
        { clave: 'fecha', ordenable: true, titulo: 'Fecha', render: (r) => fecha(r.fecha) },
        { clave: 'beneficiario', titulo: 'Beneficiario', render: beneficiario },
        {
          clave: 'items',
          titulo: 'Entregado',
          render: (r) =>
            r.items?.map((i: any, k: number) => (
              <div key={k} className="nowrap">
                {ref(i.productoId)}: {num(i.cantidad)} {i.productoId?.unidad} <span className="ayuda">({i.loteId?.codigo})</span>
              </div>
            )),
        },
        { clave: 'recibidoPor.nombre', titulo: 'Recibió' },
        { clave: 'personas', titulo: 'Personas', render: (r) => num(r.personas) },
        { clave: 'responsableId', titulo: 'Responsable', render: (r) => ref(r.responsableId) },
      ]}
      acciones={(r) => (
        <Link className="boton-texto fuerte" href={`/entregas/${r._id}`}>
          Comprobante
        </Link>
      )}
    />
  );
}

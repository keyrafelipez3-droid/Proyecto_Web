'use client';

import { useEffect, useState } from 'react';
import { CrudPage } from '@/components/ui/CrudPage';
import { api } from '@/lib/api';
import { bs, etiqueta, fecha, ref } from '@/lib/formato';
import { hoy } from '@/lib/formato';
import { BotonConstancia } from '@/components/constancias/BotonConstancia';

function Saldo({ version }: { version: number }) {
  const [s, setS] = useState<{ saldo: number; totalAportes: number; totalCompras: number } | null>(null);
  useEffect(() => {
    api<typeof s>('/aportes/saldo').then(setS).catch(() => undefined);
  }, [version]);
  if (!s) return null;
  return (
    <div className="tarjetas">
      <div className="tarjeta destacada">
        <span className="tarjeta-valor">{bs(s.saldo)}</span>
        <span className="tarjeta-titulo">Saldo disponible</span>
      </div>
      <div className="tarjeta">
        <span className="tarjeta-valor">{bs(s.totalAportes)}</span>
        <span className="tarjeta-titulo">Total aportes</span>
      </div>
      <div className="tarjeta">
        <span className="tarjeta-valor">{bs(s.totalCompras)}</span>
        <span className="tarjeta-titulo">Total compras</span>
      </div>
    </div>
  );
}

export default function AportesPage() {
  return (
    <CrudPage
      titulo="Aportes"
      descripcion="Solo donaciones en dinero y sus comprobantes. El saldo financia Compras; los alimentos recibidos se registran en Donaciones."
      endpoint="/aportes"
      singular="aporte"
      encabezado={({ version }) => <Saldo version={version} />}
      inicial={{ fecha: hoy() }}
      columnas={[
        { clave: 'fecha', ordenable: true, titulo: 'Fecha', render: (r) => fecha(r.fecha) },
        { clave: 'donanteId', titulo: 'Donante', render: (r) => ref(r.donanteId) },
        { clave: 'monto', ordenable: true, titulo: 'Monto', render: (r) => bs(r.monto) },
        { clave: 'formaPago', titulo: 'Forma de pago', render: (r) => etiqueta(r.formaPago) },
        {
          clave: 'comprobanteId',
          titulo: 'Comprobante',
          render: (r) =>
            r.comprobanteId?.url ? (
              <a href={r.comprobanteId.url} target="_blank" rel="noreferrer">
                Ver
              </a>
            ) : (
              '—'
            ),
        },
      ]}
      campos={[
        { clave: 'donanteId', etiqueta: 'Donante', tipo: 'ref', endpoint: '/donantes?activo=true', requerido: true },
        { clave: 'monto', etiqueta: 'Monto (Bs)', tipo: 'number', positivo: true, max: 10000000, requerido: true },
        { clave: 'fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true, noFutura: true },
        { clave: 'formaPago', etiqueta: 'Forma de pago', tipo: 'select', opciones: ['efectivo', 'transferencia', 'qr', 'cheque'], requerido: true },
        { clave: 'comprobanteId', etiqueta: 'Comprobante', tipo: 'archivo', tabla: 'aportes', aceptar: '.pdf,.jpg,.jpeg,.png' },
      ]}
      acciones={(r, ctx) => (r.activo ? <BotonConstancia tipo="dinero" origenId={r._id} avisar={ctx.avisar} /> : null)}
    />
  );
}

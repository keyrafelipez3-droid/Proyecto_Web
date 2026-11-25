'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { bs, fecha, ref } from '@/lib/formato';
import { hoy } from '@/lib/formato';

export default function ComprasPage() {
  return (
    <CrudPage
      titulo="Compras"
      descripcion="Compras a proveedores. La API calcula el total y rechaza la compra si el saldo no alcanza."
      endpoint="/compras"
      singular="compra"
      filtro={{ clave: 'estado', opciones: ['registrada', 'recibida'] }}
      inicial={{ fecha: hoy(), items: [{}] }}
      columnas={[
        { clave: 'fecha', titulo: 'Fecha', render: (r) => fecha(r.fecha) },
        { clave: 'proveedorId', titulo: 'Proveedor', render: (r) => ref(r.proveedorId) },
        {
          clave: 'items',
          titulo: 'Items',
          render: (r) => r.items?.map((i: any) => `${ref(i.productoId)} × ${i.cantidad}`).join(', '),
        },
        { clave: 'total', titulo: 'Total', render: (r) => bs(r.total) },
        {
          clave: 'facturaId',
          titulo: 'Factura',
          render: (r) =>
            r.facturaId?.url ? (
              <a href={r.facturaId.url} target="_blank" rel="noreferrer">
                Ver
              </a>
            ) : (
              '—'
            ),
        },
        { clave: 'estado', titulo: 'Estado' },
      ]}
      campos={[
        { clave: 'proveedorId', etiqueta: 'Proveedor', tipo: 'ref', endpoint: '/proveedores?activo=true', requerido: true },
        { clave: 'fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true, noFutura: true },
        {
          clave: 'items',
          etiqueta: 'Items',
          tipo: 'lista',
          minimo: 1,
          subcampos: [
            { clave: 'productoId', etiqueta: 'Producto', tipo: 'ref', endpoint: '/productos?activo=true', requerido: true },
            { clave: 'cantidad', etiqueta: 'Cantidad', tipo: 'number', positivo: true, requerido: true },
            { clave: 'precioUnitario', etiqueta: 'Precio unitario (Bs)', tipo: 'number', positivo: true, requerido: true },
          ],
        },
        { clave: 'facturaId', etiqueta: 'Factura', tipo: 'archivo', tabla: 'compras', aceptar: '.pdf,.jpg,.jpeg,.png' },
      ]}
    />
  );
}

'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { bs, fecha, ref } from '@/lib/formato';
import { hoy } from '@/lib/formato';


export default function ComprasPage() {
  return (
    <CrudPage
      titulo="Compras"
      descripcion="Alimentos adquiridos con aportes económicos. Cada compra usa un proveedor, descuenta el saldo disponible y, al recibirse, genera lotes en inventario."
      endpoint="/compras"
      singular="compra"
      rolesEscritura={['coordinador']}
      busqueda={false}
      puedeEditar={(r) => r.estado === 'registrada'}
      puedeDesactivar={(r) => r.estado === 'registrada'}
      acciones={(r, ctx) => {
        if (r.estado !== 'registrada' || r.activo === false) return null;
        const adquiridos = new Map<string, number>();
        for (const item of r.items ?? []) {
          const id = String(item.productoId?._id ?? item.productoId ?? '');
          adquiridos.set(id, (adquiridos.get(id) ?? 0) + Number(item.cantidad));
        }
        return (
          <button type="button" className="boton-texto con-icono" onClick={() => ctx.abrir({
            titulo: 'Recibir compra en inventario',
            url: `/compras/${r._id}/recibir`,
            metodo: 'POST',
            campos: [
              {
                clave: 'items', etiqueta: 'Lotes a ingresar', tipo: 'lista', minimo: 1,
                ayuda: 'Las cantidades deben coincidir con lo comprado. Puedes dividir un producto en varios lotes según vencimiento y ubicación.',
                subcampos: [
                  { clave: 'productoId', etiqueta: 'Producto comprado', tipo: 'ref', endpoint: '/productos?activo=true', requerido: true },
                  { clave: 'cantidad', etiqueta: 'Cantidad recibida', tipo: 'number', positivo: true, requerido: true },
                  { clave: 'ubicacionId', etiqueta: 'Ubicación de almacenamiento', tipo: 'ref', endpoint: '/ubicaciones?activo=true', requerido: true },
                  { clave: 'tipoFecha', etiqueta: 'La fecha impresa es', tipo: 'select', opciones: ['vencimiento', 'consumo_preferente'] },
                  { clave: 'vencimiento', etiqueta: 'Fecha impresa (si aplica)', tipo: 'date' },
                  { clave: 'loteFabricante', etiqueta: 'Lote del fabricante', tipo: 'text', maxLargo: 60, placeholder: 'Ej. L2611A' },
                  { clave: 'temperaturaRecepcion', etiqueta: 'Temperatura al recibir (°C)', tipo: 'number', min: -60, max: 60, paso: 0.1, ayuda: 'Obligatoria si va a cámara fría o congelador.' },
                ],
              },
              { clave: 'observaciones', etiqueta: 'Observaciones de la recepción', tipo: 'textarea' },
            ],
            valores: {
              items: (r.items ?? []).map((i: any) => ({
                productoId: String(i.productoId?._id ?? i.productoId ?? ''),
                cantidad: Number(i.cantidad),
                tipoFecha: 'vencimiento',
              })),
            },
            validar: (v): Record<string, string> => {
              const recibidos = new Map<string, number>();
              for (const item of v.items ?? []) {
                const id = String(item.productoId ?? '');
                if (!adquiridos.has(id)) return { items: 'Hay un producto que no pertenece a esta compra.' };
                recibidos.set(id, (recibidos.get(id) ?? 0) + Number(item.cantidad));
              }
              for (const [id, cantidad] of adquiridos) {
                if (Math.abs((recibidos.get(id) ?? 0) - cantidad) > 0.0001) {
                  return { items: 'Cada producto debe recibirse exactamente en la cantidad comprada.' };
                }
              }
              return {};
            },
          })}>
            Recibir en inventario
          </button>
        );
      }}
      filtro={{ clave: 'estado', opciones: ['registrada', 'recibida'] }}
      inicial={{ fecha: hoy(), items: [{}] }}
      columnas={[
        { clave: 'fecha', ordenable: true, titulo: 'Fecha', render: (r) => fecha(r.fecha) },
        { clave: 'proveedorId', titulo: 'Proveedor', render: (r) => ref(r.proveedorId) },
        {
          clave: 'items',
          titulo: 'Items',
          render: (r) => r.items?.map((i: any) => `${ref(i.productoId)} × ${i.cantidad}`).join(', '),
        },
        { clave: 'total', ordenable: true, titulo: 'Total', render: (r) => bs(r.total) },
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
        { clave: 'estado', ordenable: true, titulo: 'Estado' },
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

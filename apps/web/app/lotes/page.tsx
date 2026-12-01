'use client';

import Link from 'next/link';
import { CrudPage } from '@/components/ui/CrudPage';
import { api } from '@/lib/api';
import { etiqueta, fecha, num, ref } from '@/lib/formato';
import { validarMovimiento } from '@/lib/reglas-movimiento';

export default function LotesPage() {
  return (
    <CrudPage
      titulo="Lotes"
      descripcion="Inventario por lote. El disponible solo cambia con movimientos y siempre cuadra con ellos."
      endpoint="/lotes"
      singular="lote"
      puedeCrear={false}
      puedeDesactivar={(r) => !(r.disponible > 0)}
      columnas={[
        { clave: 'codigo', titulo: 'Código', render: (r) => <Link className="nowrap enlace-fuerte" href={`/lotes/${r._id}`}>{r.codigo}</Link> },
        { clave: 'productoId', titulo: 'Producto', render: (r) => ref(r.productoId) },
        { clave: 'ubicacionId', titulo: 'Ubicación', render: (r) => ref(r.ubicacionId) },
        { clave: 'origen', titulo: 'Origen', render: (r) => etiqueta(r.origen?.tipo) },
        { clave: 'cantidad', titulo: 'Inicial', render: (r) => num(r.cantidad) },
        { clave: 'disponible', titulo: 'Disponible', render: (r) => <strong>{num(r.disponible)} {r.productoId?.unidad}</strong> },
        { clave: 'vencimiento', titulo: 'Vence', render: (r) => fecha(r.vencimiento) },
      ]}
      campos={[{ clave: 'vencimiento', etiqueta: 'Vencimiento', tipo: 'date' }]}
      acciones={(r, ctx) => (
        <>
          <Link className="boton-texto" href={`/lotes/${r._id}`}>
            Historia
          </Link>
          <button
            className="boton-texto fuerte"
            onClick={() =>
              ctx.abrir({
                titulo: `Movimiento del lote ${r.codigo} (disponible ${num(r.disponible)})`,
                url: '/movimientos',
                metodo: 'POST',
                valores: { loteId: r._id, tipo: 'salida' },
                campos: [
                  { clave: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: ['salida', 'traslado', 'ajuste', 'merma'], requerido: true },
                  { clave: 'cantidad', etiqueta: 'Cantidad', tipo: 'number', ayuda: 'En ajuste puede ser negativa. En traslado se mueve el lote completo.' },
                  { clave: 'ubicacionDestinoId', etiqueta: 'Destino (solo traslado)', tipo: 'ref', endpoint: '/ubicaciones?activo=true' },
                  { clave: 'motivo', etiqueta: 'Motivo (obligatorio en ajuste y merma)', tipo: 'text' },
                ],
                preparar: (v) => ({ ...v, loteId: r._id }),
                validar: (v) => {
                  const errs = validarMovimiento(v);
                  if ((v.tipo === 'salida' || v.tipo === 'merma') && Number(v.cantidad) > r.disponible) {
                    errs.cantidad = `Solo hay ${r.disponible} disponible en este lote`;
                  }
                  return errs;
                },
              })
            }
          >
            Movimiento
          </button>
          <button
            className="boton-texto"
            onClick={async () => {
              const v = await api<any>(`/lotes/${r._id}/verificacion`);
              ctx.avisar(
                v.cuadra
                  ? `✓ ${v.codigo}: disponible ${v.disponible} = suma de ${v.movimientos.length} movimientos`
                  : `✘ ${v.codigo}: disponible ${v.disponible} ≠ movimientos ${v.sumaMovimientos}`,
              );
            }}
          >
            Verificar
          </button>
        </>
      )}
    />
  );
}

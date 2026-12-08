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
      descripcion="Existencias físicas por lote: cuánto ingresó, cuánto queda, dónde está y cuándo vence. Usa Movimiento únicamente para traslados, mermas o ajustes; las salidas por entrega se registran desde Entregas."
      endpoint="/lotes"
      singular="lote"
      puedeCrear={false}
      encabezado={() => <p className="aviso-info">Las donaciones recibidas crean lotes y movimientos de entrada. Las entregas registradas para solicitudes aprobadas generan movimientos de salida. Aquí se hacen las operaciones internas del almacén.</p>}
      puedeDesactivar={(r) => !(r.disponible > 0)}
      columnas={[
        { clave: 'codigo', titulo: 'Código', ordenable: true, render: (r) => <Link className="nowrap enlace-fuerte" href={`/lotes/${r._id}`}>{r.codigo}</Link> },
        { clave: 'productoId', titulo: 'Producto', render: (r) => ref(r.productoId) },
        { clave: 'ubicacionId', titulo: 'Ubicación', render: (r) => ref(r.ubicacionId) },
        { clave: 'origen', titulo: 'Origen', render: (r) => etiqueta(r.origen?.tipo) },
        { clave: 'cantidad', titulo: 'Inicial', render: (r) => num(r.cantidad) },
        { clave: 'disponible', titulo: 'Disponible', ordenable: true, render: (r) => <strong>{num(r.disponible)} {r.productoId?.unidad}</strong> },
        {
          clave: 'vencimiento',
          titulo: 'Fecha',
          ordenable: true,
          render: (r) => (r.vencimiento ? `${r.tipoFecha === 'consumo_preferente' ? 'Pref. ' : ''}${fecha(r.vencimiento)}` : '—'),
        },
        { clave: 'loteFabricante', titulo: 'Lote fab.', render: (r) => r.loteFabricante || '—' },
        { clave: 'retenido', titulo: 'Retenido', render: (r) => (r.retenido ? <span className="estado estado-peligro">Retenido</span> : '—') },
      ]}
      campos={[{ clave: 'vencimiento', etiqueta: 'Vencimiento', tipo: 'date' }]}
      acciones={(r, ctx) => (
        <>
          <Link className="boton-texto" href={`/lotes/${r._id}`}>
            Historia
          </Link>
          <Link className="boton-texto" href={`/lotes/etiquetas?ids=${r._id}`}>
            Etiqueta
          </Link>
          {r.activo !== false ? <button
            className="boton-texto fuerte"
            onClick={() =>
              ctx.abrir({
                titulo: `Movimiento del lote ${r.codigo} (disponible ${num(r.disponible)})`,
                url: '/movimientos',
                metodo: 'POST',
                valores: { loteId: r._id, tipo: 'merma' },
                campos: [
                  { clave: 'tipo', etiqueta: 'Operación interna', tipo: 'select', opciones: ['merma', 'traslado', 'ajuste'], requerido: true, ayuda: 'Las salidas a beneficiarios se registran en Entregas, vinculadas a una solicitud.' },
                  { clave: 'cantidad', etiqueta: 'Cantidad', tipo: 'number', ayuda: 'En ajuste puede ser negativa. En traslado se mueve el lote completo.' },
                  { clave: 'ubicacionDestinoId', etiqueta: 'Destino (solo traslado)', tipo: 'ref', endpoint: '/ubicaciones?activo=true' },
                  { clave: 'motivo', etiqueta: 'Motivo (obligatorio en ajuste y merma)', tipo: 'text' },
                ],
                preparar: (v) => ({ ...v, loteId: r._id }),
                validar: (v) => {
                  const errs = validarMovimiento(v);
                  if (v.tipo === 'merma' && Number(v.cantidad) > r.disponible) {
                    errs.cantidad = `Solo hay ${r.disponible} disponible en este lote`;
                  }
                  return errs;
                },
              })
            }
          >
            Registrar operación
          </button> : null}
          <button
            className="boton-texto"
            onClick={async () => {
              try {
                const v = await api<any>(`/lotes/${r._id}/verificacion`);
                ctx.avisar(
                  v.cuadra
                    ? `✓ ${v.codigo}: disponible ${v.disponible} = suma de ${v.movimientos.length} movimientos`
                    : `✘ ${v.codigo}: disponible ${v.disponible} ≠ movimientos ${v.sumaMovimientos}`,
                );
              } catch (e) {
                ctx.avisar(`No se pudo verificar el lote: ${(e as Error).message}`);
              }
            }}
          >
            Verificar
          </button>
        </>
      )}
    />
  );
}

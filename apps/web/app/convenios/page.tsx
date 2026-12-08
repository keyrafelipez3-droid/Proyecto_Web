'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import type { Campo } from '@/components/ui/campos';
import { aFormulario } from '@/components/ui/campos';
import { etiqueta, fecha, ref } from '@/lib/formato';
import { rangoFechas } from '@/lib/validacion';

const campos: Campo[] = [
  { clave: 'donanteId', etiqueta: 'Donante', tipo: 'ref', endpoint: '/donantes?activo=true', requerido: true },
  { clave: 'frecuencia', etiqueta: 'Frecuencia', tipo: 'select', opciones: ['semanal', 'quincenal', 'mensual', 'eventual'], requerido: true },
  { clave: 'vigencia.desde', etiqueta: 'Vigente desde', tipo: 'date', requerido: true },
  { clave: 'vigencia.hasta', etiqueta: 'Vigente hasta', tipo: 'date', requerido: true },
  {
    clave: 'productos',
    etiqueta: 'Productos comprometidos',
    tipo: 'lista',
    subcampos: [
      { clave: 'productoId', etiqueta: 'Producto', tipo: 'ref', endpoint: '/productos?activo=true', requerido: true },
      { clave: 'cantidad', etiqueta: 'Cantidad', tipo: 'number', positivo: true, requerido: true },
    ],
  },
  { clave: 'condiciones', etiqueta: 'Condiciones', tipo: 'textarea' },
  { clave: 'archivoId', etiqueta: 'PDF firmado', tipo: 'archivo', tabla: 'convenios', aceptar: '.pdf' },
];

const validarVigencia = (v: Record<string, unknown>) =>
  rangoFechas(v, 'vigencia.desde', 'vigencia.hasta', 'La fecha de fin no puede ser anterior a la de inicio');

const camposVersion = campos.filter((c) => c.clave !== 'donanteId');

export default function ConveniosPage() {
  return (
    <CrudPage
      titulo="Convenios"
      descripcion="Acuerdos con donantes y su historial. Para modificar un convenio utiliza Nueva versión: así el acuerdo anterior permanece disponible para auditoría."
      endpoint="/convenios"
      singular="convenio"
      puedeEditar={false}
      filtro={{ clave: 'estado', opciones: ['vigente', 'reemplazado', 'vencido'] }}
      columnas={[
        { clave: 'donanteId', titulo: 'Donante', render: (r) => ref(r.donanteId) },
        { clave: 'version', ordenable: true, titulo: 'Versión', render: (r) => `v${r.version}` },
        { clave: 'frecuencia', titulo: 'Frecuencia', render: (r) => etiqueta(r.frecuencia) },
        { clave: 'vigencia', titulo: 'Vigencia', render: (r) => `${fecha(r.vigencia?.desde)} – ${fecha(r.vigencia?.hasta)}` },
        { clave: 'productos', titulo: 'Productos', render: (r) => r.productos?.map((p: any) => `${ref(p.productoId)} (${p.cantidad})`).join(', ') || '—' },
        {
          clave: 'archivoId',
          titulo: 'PDF',
          render: (r) =>
            r.archivoId?.url ? (
              <a href={r.archivoId.url} target="_blank" rel="noreferrer">
                Ver PDF
              </a>
            ) : (
              '—'
            ),
        },
        { clave: 'estado', ordenable: true, titulo: 'Estado' },
      ]}
      campos={campos}
      validar={validarVigencia}
      acciones={(r, ctx) =>
        r.estado === 'vigente' && r.activo ? (
          <button
            className="boton-texto"
            onClick={() =>
              ctx.abrir({
                titulo: `Nueva versión (v${r.version + 1})`,
                url: `/convenios/${r._id}/nueva-version`,
                metodo: 'POST',
                campos: camposVersion,
                validar: validarVigencia,
                valores: aFormulario(r, camposVersion),
              })
            }
          >
            Nueva versión
          </button>
        ) : null
      }
    />
  );
}

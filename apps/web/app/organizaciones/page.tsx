'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import Link from 'next/link';
import { textoGeo } from '@/components/ui/campos';
import { etiqueta, num } from '@/lib/formato';
import { api } from '@/lib/api';
import { PATRONES } from '@/lib/validacion';

export default function OrganizacionesPage() {
  return (
    <CrudPage
      titulo="Organizaciones"
      descripcion="Hogares, asilos, comedores y centros de acogida. Solo las verificadas pueden pedir alimentos."
      endpoint="/organizaciones"
      filtroDepartamento
      archivoCsv="organizaciones"
      singular="organización"
      filtro={{ clave: 'estado', opciones: ['pendiente', 'verificada', 'inactiva'] }}
      columnas={[
        { clave: 'nombre', titulo: 'Nombre', render: (r) => <Link href={`/organizaciones/${r._id}`}>{r.nombre}</Link> },
        { clave: 'tipo', titulo: 'Tipo', render: (r) => etiqueta(r.tipo), csv: (r) => etiqueta(r.tipo) },
        { clave: 'zona', titulo: 'Zona' },
        { clave: 'geo', titulo: 'Departamento', render: (r) => textoGeo(r.geo), csv: (r) => textoGeo(r.geo) },
        { clave: 'responsable.nombre', titulo: 'Responsable' },
        { clave: 'personasAtendidas', titulo: 'Personas', render: (r) => num(r.personasAtendidas) },
        { clave: 'estado', titulo: 'Estado', csv: (r) => etiqueta(r.estado) },
        {
          clave: 'documentoId',
          titulo: 'Respaldo',
          csv: (r) => r.documentoId?.url,
          render: (r) =>
            r.documentoId?.url ? (
              <a href={r.documentoId.url} target="_blank" rel="noreferrer">
                Ver
              </a>
            ) : (
              '—'
            ),
        },
      ]}
      campos={[
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, patron: PATRONES.nombre },
        { clave: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: ['hogar', 'asilo', 'comedor', 'acogida', 'otro'], requerido: true },
        { clave: 'zona', etiqueta: 'Zona', tipo: 'text' },
        { clave: 'geo', etiqueta: 'Ubicación en Bolivia', tipo: 'ubicacion' },
        { clave: 'responsable.nombre', etiqueta: 'Responsable', tipo: 'text' },
        { clave: 'responsable.telefono', etiqueta: 'Teléfono del responsable', tipo: 'text', patron: PATRONES.telefono },
        { clave: 'personasAtendidas', etiqueta: 'Personas atendidas', tipo: 'number', min: 0, entero: true, requerido: true },
        { clave: 'documentoId', etiqueta: 'Respaldo de la verificación (personería, acta o foto)', tipo: 'archivo', tabla: 'organizaciones', aceptar: '.pdf,.docx,.jpg,.jpeg,.png' },
      ]}
      acciones={(r, ctx) =>
        r.estado === 'pendiente' ? (
          <button
            className="boton-texto fuerte"
            onClick={async () => {
              await api(`/organizaciones/${r._id}`, { method: 'PATCH', body: { estado: 'verificada' } });
              ctx.avisar(`${r.nombre} verificada`);
              ctx.recargar();
            }}
          >
            Verificar
          </button>
        ) : null
      }
    />
  );
}

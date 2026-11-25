'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, num } from '@/lib/formato';
import { api } from '@/lib/api';
import { PATRONES } from '@/lib/validacion';

export default function OrganizacionesPage() {
  return (
    <CrudPage
      titulo="Organizaciones"
      descripcion="Hogares, asilos, comedores y centros de acogida. Solo las verificadas pueden pedir alimentos."
      endpoint="/organizaciones"
      singular="organización"
      filtro={{ clave: 'estado', opciones: ['pendiente', 'verificada', 'inactiva'] }}
      columnas={[
        { clave: 'nombre', titulo: 'Nombre' },
        { clave: 'tipo', titulo: 'Tipo', render: (r) => etiqueta(r.tipo) },
        { clave: 'zona', titulo: 'Zona' },
        { clave: 'responsable.nombre', titulo: 'Responsable' },
        { clave: 'personasAtendidas', titulo: 'Personas', render: (r) => num(r.personasAtendidas) },
        { clave: 'estado', titulo: 'Estado' },
      ]}
      campos={[
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, patron: PATRONES.nombre },
        { clave: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: ['hogar', 'asilo', 'comedor', 'acogida', 'otro'], requerido: true },
        { clave: 'zona', etiqueta: 'Zona', tipo: 'text' },
        { clave: 'responsable.nombre', etiqueta: 'Responsable', tipo: 'text' },
        { clave: 'responsable.telefono', etiqueta: 'Teléfono del responsable', tipo: 'text', patron: PATRONES.telefono },
        { clave: 'personasAtendidas', etiqueta: 'Personas atendidas', tipo: 'number', min: 0, entero: true, requerido: true },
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

'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { PATRONES } from '@/lib/validacion';

export default function ProveedoresPage() {
  return (
    <CrudPage
      titulo="Proveedores"
      descripcion="Empresas a las que se compra con el dinero de los aportes."
      endpoint="/proveedores"
      singular="proveedor"
      columnas={[
        { clave: 'nombre', ordenable: true, titulo: 'Nombre' },
        { clave: 'nit', titulo: 'NIT' },
        { clave: 'contacto.nombre', titulo: 'Contacto' },
        { clave: 'contacto.telefono', titulo: 'Teléfono' },
        { clave: 'activo', titulo: 'Activo', render: (r) => (r.activo ? 'Sí' : 'No') },
      ]}
      campos={[
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, patron: PATRONES.nombre },
        { clave: 'nit', etiqueta: 'NIT', tipo: 'text', requerido: true, patron: PATRONES.nit },
        { clave: 'contacto.nombre', etiqueta: 'Persona de contacto', tipo: 'text' },
        { clave: 'contacto.telefono', etiqueta: 'Teléfono', tipo: 'text', patron: PATRONES.telefono, placeholder: '70012345' },
        { clave: 'contacto.email', etiqueta: 'Email', tipo: 'email' },
      ]}
    />
  );
}

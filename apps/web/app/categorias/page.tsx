'use client';

import { CrudPage } from '@/components/ui/CrudPage';

export default function CategoriasPage() {
  return (
    <CrudPage
      titulo="Categorías"
      descripcion="Agrupan los productos. Las que requieren frío van a ubicaciones refrigeradas."
      endpoint="/categorias"
      singular="categoría"
      rolesEscritura={['coordinador']}
      columnas={[
        { clave: 'nombre', ordenable: true, titulo: 'Nombre' },
        { clave: 'requiereFrio', titulo: 'Requiere frío', render: (r) => (r.requiereFrio ? 'Sí' : 'No') },
        { clave: 'activo', titulo: 'Activa', render: (r) => (r.activo ? 'Sí' : 'No') },
      ]}
      campos={[
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, maxLargo: 60 },
        { clave: 'requiereFrio', etiqueta: 'Requiere frío', tipo: 'checkbox' },
      ]}
    />
  );
}

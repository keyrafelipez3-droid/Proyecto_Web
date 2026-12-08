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
        { clave: 'factorCo2', titulo: 'kg CO2 por kg', render: (r) => r.factorCo2 ?? '2,5 (FAO)' },
        { clave: 'activo', titulo: 'Activa', render: (r) => (r.activo ? 'Sí' : 'No') },
      ]}
      campos={[
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, maxLargo: 60 },
        { clave: 'requiereFrio', etiqueta: 'Requiere frío', tipo: 'checkbox' },
        { clave: 'factorCo2', etiqueta: 'CO2 evitado por kg rescatado (kg CO2e)', tipo: 'number', min: 0, max: 100, paso: 0.01, ayuda: 'Vacío = 2,5 (promedio FAO). Carnes y lácteos suelen ser más altos.' },
      ]}
    />
  );
}

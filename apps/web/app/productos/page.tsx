'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, ref } from '@/lib/formato';

export default function ProductosPage() {
  return (
    <CrudPage
      titulo="Productos"
      descripcion="Catálogo de tipos de alimentos y sus unidades. Aquí no se registra stock: la cantidad real pertenece a cada lote."
      endpoint="/productos"
      singular="producto"
      rolesEscritura={['coordinador']}
      columnas={[
        { clave: 'nombre', ordenable: true, titulo: 'Nombre' },
        { clave: 'categoriaId', titulo: 'Categoría', render: (r) => ref(r.categoriaId) },
        { clave: 'unidad', ordenable: true, titulo: 'Unidad', render: (r) => etiqueta(r.unidad) },
        { clave: 'frio', titulo: 'Frío', render: (r) => (r.categoriaId?.requiereFrio ? 'Sí' : 'No') },
        { clave: 'activo', ordenable: true, titulo: 'Activo', render: (r) => (r.activo ? 'Sí' : 'No') },
      ]}
      campos={[
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, maxLargo: 80 },
        { clave: 'categoriaId', etiqueta: 'Categoría', tipo: 'ref', endpoint: '/categorias?activo=true', requerido: true },
        { clave: 'unidad', etiqueta: 'Unidad', tipo: 'select', opciones: ['kg', 'l', 'unidad', 'paquete'], requerido: true },
      ]}
    />
  );
}

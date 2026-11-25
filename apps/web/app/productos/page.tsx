'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, ref } from '@/lib/formato';

export default function ProductosPage() {
  return (
    <CrudPage
      titulo="Productos"
      descripcion="Catálogo de alimentos que recibe y entrega el banco."
      endpoint="/productos"
      singular="producto"
      rolesEscritura={['coordinador']}
      columnas={[
        { clave: 'nombre', titulo: 'Nombre' },
        { clave: 'categoriaId', titulo: 'Categoría', render: (r) => ref(r.categoriaId) },
        { clave: 'unidad', titulo: 'Unidad', render: (r) => etiqueta(r.unidad) },
        { clave: 'frio', titulo: 'Frío', render: (r) => (r.categoriaId?.requiereFrio ? 'Sí' : 'No') },
        { clave: 'activo', titulo: 'Activo', render: (r) => (r.activo ? 'Sí' : 'No') },
      ]}
      campos={[
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, maxLargo: 80 },
        { clave: 'categoriaId', etiqueta: 'Categoría', tipo: 'ref', endpoint: '/categorias?activo=true', requerido: true },
        { clave: 'unidad', etiqueta: 'Unidad', tipo: 'select', opciones: ['kg', 'l', 'unidad', 'paquete'], requerido: true },
      ]}
    />
  );
}

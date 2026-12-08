'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { bs, etiqueta, ref } from '@/lib/formato';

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
        { clave: 'pesoKg', titulo: 'Peso por unidad', render: (r) => (r.unidad === 'kg' ? '1 kg' : r.pesoKg ? `${r.pesoKg} kg` : <span className="error-texto">Falta</span>) },
        { clave: 'valorBs', titulo: 'Valor ref.', render: (r) => (r.valorBs ? bs(r.valorBs) : '—') },
        { clave: 'frio', titulo: 'Frío', render: (r) => (r.categoriaId?.requiereFrio ? 'Sí' : 'No') },
        { clave: 'activo', ordenable: true, titulo: 'Activo', render: (r) => (r.activo ? 'Sí' : 'No') },
      ]}
      validar={(v): Record<string, string> => (['unidad', 'paquete'].includes(String(v.unidad)) && !(Number(v.pesoKg) > 0) ? { pesoKg: 'Indica cuánto pesa una unidad en kg' } : {})}
      campos={[
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, maxLargo: 80 },
        { clave: 'categoriaId', etiqueta: 'Categoría', tipo: 'ref', endpoint: '/categorias?activo=true', requerido: true },
        { clave: 'unidad', etiqueta: 'Unidad', tipo: 'select', opciones: ['kg', 'l', 'unidad', 'paquete'], requerido: true },
        {
          clave: 'pesoKg',
          etiqueta: 'Peso de una unidad (kg)',
          tipo: 'number',
          min: 0.001,
          max: 1000,
          paso: 0.001,
          ayuda: 'Obligatorio si la unidad es unidad o paquete (ej. lata de atún = 0,17). Sirve para los kg entregados, la merma y el CO2 evitado.',
        },
        { clave: 'valorBs', etiqueta: 'Valor referencial por unidad (Bs)', tipo: 'number', min: 0, max: 100000, paso: 0.01, ayuda: 'Precio de mercado para la constancia de donación (DS 24051).' },
      ]}
    />
  );
}

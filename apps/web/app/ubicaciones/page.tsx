'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, fecha, num } from '@/lib/formato';

export default function UbicacionesPage() {
  return (
    <CrudPage
      titulo="Ubicaciones"
      descripcion="Bodegas, zonas dentro de bodega y centros de acopio de campañas."
      endpoint="/ubicaciones"
      singular="ubicación"
      filtro={{ clave: 'tipo', opciones: ['bodega', 'zona', 'acopio'] }}
      inicial={{ conservacion: 'ambiente' }}
      columnas={[
        { clave: 'nombre', titulo: 'Nombre' },
        { clave: 'tipo', titulo: 'Tipo', render: (r) => etiqueta(r.tipo) },
        { clave: 'zona', titulo: 'Zona' },
        { clave: 'conservacion', titulo: 'Conservación', render: (r) => etiqueta(r.conservacion) },
        {
          clave: 'campana',
          titulo: 'Campaña',
          render: (r) =>
            r.campana?.nombre
              ? `${r.campana.nombre} (${fecha(r.campana.fechaInicio)} – ${fecha(r.campana.fechaFin)}, meta ${num(r.campana.metaKg)} kg)`
              : '—',
        },
      ]}
      campos={[
        { clave: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: ['bodega', 'zona', 'acopio'], requerido: true },
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true },
        { clave: 'zona', etiqueta: 'Zona', tipo: 'text' },
        { clave: 'conservacion', etiqueta: 'Conservación', tipo: 'select', opciones: ['ambiente', 'refrigerado', 'congelado'] },
        { clave: 'campana.nombre', etiqueta: 'Campaña (solo acopio)', tipo: 'text' },
        { clave: 'campana.fechaInicio', etiqueta: 'Inicio de campaña', tipo: 'date' },
        { clave: 'campana.fechaFin', etiqueta: 'Fin de campaña', tipo: 'date' },
        { clave: 'campana.metaKg', etiqueta: 'Meta (kg)', tipo: 'number', min: 0 },
      ]}
    />
  );
}

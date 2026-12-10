'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { textoGeo } from '@/components/ui/campos';
import { etiqueta, fecha, num } from '@/lib/formato';
import { rangoFechas } from '@/lib/validacion';

export default function UbicacionesPage() {
  return (
    <CrudPage
      titulo="Ubicaciones"
      descripcion="Bodegas, zonas dentro de bodega y centros de acopio de campañas."
      endpoint="/ubicaciones"
      filtroDepartamento
      singular="ubicación"
      filtro={{ clave: 'tipo', opciones: ['bodega', 'zona', 'acopio'] }}
      inicial={{ conservacion: 'ambiente' }}
      rolesEscritura={['coordinador']}
      columnas={[
        { clave: 'nombre', ordenable: true, titulo: 'Nombre' },
        { clave: 'tipo', ordenable: true, titulo: 'Tipo', render: (r) => etiqueta(r.tipo) },
        { clave: 'zona', titulo: 'Zona' },
        { clave: 'geo', titulo: 'Departamento', render: (r) => textoGeo(r.geo) },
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
      validar={(v: any) => ({
        ...(v.tipo === 'acopio' && !v.campana?.nombre ? { 'campana.nombre': 'Un centro de acopio necesita el nombre de su campaña' } : {}),
        ...(v.tipo !== 'acopio' && v.campana?.nombre ? { 'campana.nombre': 'Solo los centros de acopio tienen campaña' } : {}),
        ...rangoFechas(v, 'campana.fechaInicio', 'campana.fechaFin', 'El fin de la campaña no puede ser antes del inicio'),
      })}
      campos={[
        { clave: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: ['bodega', 'zona', 'acopio'], requerido: true },
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, maxLargo: 80 },
        { clave: 'zona', etiqueta: 'Zona', tipo: 'text' },
        { clave: 'geo', etiqueta: 'Ubicación en Bolivia', tipo: 'ubicacion' },
        { clave: 'conservacion', etiqueta: 'Conservación', tipo: 'select', opciones: ['ambiente', 'refrigerado', 'congelado'] },
        { clave: 'campana.nombre', etiqueta: 'Campaña (solo acopio)', tipo: 'text' },
        { clave: 'campana.fechaInicio', etiqueta: 'Inicio de campaña', tipo: 'date' },
        { clave: 'campana.fechaFin', etiqueta: 'Fin de campaña', tipo: 'date' },
        { clave: 'campana.metaKg', etiqueta: 'Meta (kg)', tipo: 'number', positivo: true },
      ]}
    />
  );
}

'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { textoGeo } from '@/components/ui/campos';
import { etiqueta, fecha, num } from '@/lib/formato';
import { hoy } from '@/lib/formato';
import { PATRONES } from '@/lib/validacion';

export default function EmergenciasPage() {
  return (
    <CrudPage
      titulo="Emergencias"
      descripcion="Desastres y crisis atendidos junto a Alcaldías, Defensa Civil o juntas vecinales."
      endpoint="/emergencias"
      filtroDepartamento
      singular="emergencia"
      filtro={{ clave: 'estado', opciones: ['activa', 'cerrada'] }}
      inicial={{ fecha: hoy() }}
      columnas={[
        { clave: 'fecha', titulo: 'Fecha', render: (r) => fecha(r.fecha) },
        { clave: 'tipo', titulo: 'Tipo', render: (r) => etiqueta(r.tipo) },
        { clave: 'zona', titulo: 'Zona' },
        { clave: 'geo', titulo: 'Departamento', render: (r) => textoGeo(r.geo) },
        { clave: 'afectados', titulo: 'Afectados', render: (r) => num(r.afectados) },
        { clave: 'autoridad', titulo: 'Autoridad', render: (r) => [r.autoridad?.nombre, r.autoridad?.cargo].filter(Boolean).join(' · ') || '—' },
        { clave: 'estado', titulo: 'Estado' },
      ]}
      campos={[
        { clave: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: ['inundacion', 'incendio', 'sequia', 'crisis', 'otra'], requerido: true },
        { clave: 'zona', etiqueta: 'Zona', tipo: 'text', requerido: true },
        { clave: 'geo', etiqueta: 'Ubicación en Bolivia', tipo: 'ubicacion' },
        { clave: 'fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true, maxDiasFuturos: 2, ayuda: 'Puede ser hasta 2 días después de hoy, para dar tiempo a reaccionar.' },
        { clave: 'afectados', etiqueta: 'Personas afectadas', tipo: 'number', min: 0, entero: true, requerido: true },
        { clave: 'autoridad.nombre', etiqueta: 'Autoridad: nombre', tipo: 'text' },
        { clave: 'autoridad.cargo', etiqueta: 'Autoridad: cargo', tipo: 'text' },
        { clave: 'autoridad.telefono', etiqueta: 'Autoridad: teléfono', tipo: 'text', patron: PATRONES.telefono },
      ]}
    />
  );
}

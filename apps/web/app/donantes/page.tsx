'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { textoGeo } from '@/components/ui/campos';
import { etiqueta } from '@/lib/formato';
import { PATRONES } from '@/lib/validacion';

export default function DonantesPage() {
  return (
    <CrudPage
      titulo="Donantes"
      descripcion="Empresas, instituciones y personas que donan alimentos o dinero."
      endpoint="/donantes"
      filtroDepartamento
      archivoCsv="donantes"
      singular="donante"
      filtro={{ clave: 'tipo', opciones: ['empresa', 'institucion', 'persona'] }}
      columnas={[
        { clave: 'nombre', titulo: 'Nombre' },
        { clave: 'tipo', titulo: 'Tipo', render: (r) => etiqueta(r.tipo), csv: (r) => etiqueta(r.tipo) },
        { clave: 'nitCi', titulo: 'NIT / CI' },
        { clave: 'contacto.nombre', titulo: 'Contacto' },
        { clave: 'contacto.telefono', titulo: 'Teléfono' },
        { clave: 'activo', titulo: 'Activo', render: (r) => (r.activo ? 'Sí' : 'No'), csv: (r) => (r.activo ? 'Sí' : 'No') },
        { clave: 'geo', titulo: 'Departamento', render: (r) => textoGeo(r.geo), csv: (r) => textoGeo(r.geo) },
      ]}
      validar={(v): Record<string, string> => (v.tipo !== 'persona' && !v.nitCi ? { nitCi: 'Las empresas e instituciones deben registrar su NIT' } : {})}
      campos={[
        { clave: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: ['empresa', 'institucion', 'persona'], requerido: true },
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, patron: PATRONES.nombre },
        { clave: 'nitCi', etiqueta: 'NIT o CI', tipo: 'text', patron: PATRONES.nitCi, ayuda: 'NIT para empresas e instituciones, CI para personas' },
        { clave: 'direccion', etiqueta: 'Dirección', tipo: 'text' },
        { clave: 'geo', etiqueta: 'Ubicación en Bolivia', tipo: 'ubicacion' },
        { clave: 'contacto.nombre', etiqueta: 'Persona de contacto', tipo: 'text' },
        { clave: 'contacto.telefono', etiqueta: 'Teléfono', tipo: 'text', patron: PATRONES.telefono, placeholder: '70012345' },
        { clave: 'contacto.email', etiqueta: 'Email', tipo: 'email' },
      ]}
    />
  );
}

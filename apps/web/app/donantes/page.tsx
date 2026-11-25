'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta } from '@/lib/formato';

export default function DonantesPage() {
  return (
    <CrudPage
      titulo="Donantes"
      descripcion="Empresas, instituciones y personas que donan alimentos o dinero."
      endpoint="/donantes"
      singular="donante"
      filtro={{ clave: 'tipo', opciones: ['empresa', 'institucion', 'persona'] }}
      columnas={[
        { clave: 'nombre', titulo: 'Nombre' },
        { clave: 'tipo', titulo: 'Tipo', render: (r) => etiqueta(r.tipo) },
        { clave: 'nitCi', titulo: 'NIT / CI' },
        { clave: 'contacto.nombre', titulo: 'Contacto' },
        { clave: 'contacto.telefono', titulo: 'Teléfono' },
        { clave: 'activo', titulo: 'Activo', render: (r) => (r.activo ? 'Sí' : 'No') },
      ]}
      campos={[
        { clave: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: ['empresa', 'institucion', 'persona'], requerido: true },
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true },
        { clave: 'nitCi', etiqueta: 'NIT o CI', tipo: 'text', ayuda: 'NIT para empresas e instituciones, CI para personas' },
        { clave: 'direccion', etiqueta: 'Dirección', tipo: 'text' },
        { clave: 'contacto.nombre', etiqueta: 'Persona de contacto', tipo: 'text' },
        { clave: 'contacto.telefono', etiqueta: 'Teléfono', tipo: 'text' },
        { clave: 'contacto.email', etiqueta: 'Email', tipo: 'email' },
      ]}
    />
  );
}

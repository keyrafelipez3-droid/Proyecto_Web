'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { textoGeo } from '@/components/ui/campos';
import { etiqueta } from '@/lib/formato';
import { PATRONES } from '@/lib/validacion';

export default function DonantesPage() {
  return (
    <CrudPage
      titulo="Donantes"
      descripcion="Directorio de quienes apoyan al Banco. Aquí solo se administran los datos del donante; los alimentos y el dinero se registran en módulos separados."
      endpoint="/donantes"
      singular="donante"
      filtro={{ clave: 'tipo', opciones: ['empresa', 'institucion', 'persona'] }}
      columnas={[
        { clave: 'nombre', ordenable: true, titulo: 'Nombre' },
        { clave: 'tipo', ordenable: true, titulo: 'Tipo', render: (r) => etiqueta(r.tipo) },
        { clave: 'nitCi', ordenable: true, titulo: 'NIT / CI' },
        { clave: 'contacto.nombre', titulo: 'Contacto' },
        { clave: 'contacto.telefono', titulo: 'Teléfono' },
        { clave: 'activo', ordenable: true, titulo: 'Activo', render: (r) => (r.activo ? 'Sí' : 'No') },
        { clave: 'geo', titulo: 'Departamento', render: (r) => textoGeo(r.geo) },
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

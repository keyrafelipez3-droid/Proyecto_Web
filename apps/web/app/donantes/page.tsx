'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CrudPage } from '@/components/ui/CrudPage';
import { FichaDonante } from '@/components/FichaDonante';
import { textoGeo } from '@/components/ui/campos';
import { etiqueta } from '@/lib/formato';
import { PATRONES } from '@/lib/validacion';

export default function DonantesPage() {
  const [ficha, setFicha] = useState<string | null>(null);
  return (
    <>
    <CrudPage
      titulo="Donantes"
      descripcion="Directorio de quienes apoyan al Banco: datos y contacto. Toca un nombre para ver su ficha con lo que donó; los alimentos y el dinero se registran en Donaciones y Aportes."
      endpoint="/donantes"
      filtroDepartamento
      singular="donante"
      filtro={{ clave: 'tipo', opciones: ['empresa', 'institucion', 'persona'] }}
      columnas={[
        {
          clave: 'nombre',
          ordenable: true,
          titulo: 'Nombre',
          texto: (r) => r.nombre,
          render: (r) => (
            <button type="button" className="enlace-boton" onClick={() => setFicha(r._id)} title="Ver ficha: donaciones, kg y aportes">
              {r.nombre}
            </button>
          ),
        },
        { clave: 'tipo', ordenable: true, titulo: 'Tipo', render: (r) => etiqueta(r.tipo) },
        { clave: 'nitCi', ordenable: true, titulo: 'NIT / CI' },
        { clave: 'contacto.nombre', titulo: 'Contacto' },
        { clave: 'contacto.telefono', titulo: 'Teléfono' },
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
      acciones={(r) => (
        <Link className="boton-texto" href={`/donaciones?donanteId=${r._id}`}>
          Donaciones
        </Link>
      )}
    />
    {ficha ? <FichaDonante id={ficha} cerrar={() => setFicha(null)} /> : null}
    </>
  );
}

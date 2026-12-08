'use client';

import { useState } from 'react';
import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, fechaHora, ref } from '@/lib/formato';

const ACCIONES = [
  'crear', 'editar', 'desactivar', 'login', 'recibir', 'aprobar', 'rechazar', 'retener', 'liberar', 'descargar', 'restablecer-clave', 'dos-pasos', 'anonimizar',
];

const valor = (v: unknown) => {
  if (v === undefined || v === null || v === '') return 'vacío';
  if (typeof v === 'object') return JSON.stringify(v).slice(0, 80);
  return String(v).slice(0, 80);
};

export default function BitacoraPage() {
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [tabla, setTabla] = useState('');
  return (
    <CrudPage
      titulo="Bitácora"
      descripcion="Quién hizo qué, cuándo y desde qué IP, con el valor anterior y el nuevo de cada campo cambiado. No se edita ni se borra."
      endpoint="/bitacora"
      singular="registro"
      puedeCrear={false}
      busqueda={false}
      ordenamiento={false}
      puedeEditar={false}
      puedeDesactivar={false}
      filtro={{ clave: 'accion', opciones: ACCIONES }}
      filtrosFijos={{ desde, hasta, tabla }}
      encabezado={() => (
        <div className="barra">
          <label>
            Desde <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
          </label>
          <label>
            Hasta <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
          </label>
          <label>
            Tabla <input value={tabla} onChange={(e) => setTabla(e.target.value.trim())} placeholder="ej. lotes" size={12} />
          </label>
        </div>
      )}
      columnas={[
        { clave: 'fecha', titulo: 'Fecha', render: (r) => fechaHora(r.fecha) },
        { clave: 'usuarioId', titulo: 'Usuario', render: (r) => ref(r.usuarioId) },
        { clave: 'accion', titulo: 'Acción', render: (r) => etiqueta(r.accion) },
        { clave: 'tabla', titulo: 'Tabla' },
        { clave: 'registroId', titulo: 'Registro', render: (r) => <code>{String(r.registroId ?? '—').slice(-8)}</code> },
        {
          clave: 'cambios',
          titulo: 'Cambios',
          ordenable: false,
          render: (r) =>
            r.cambios?.length ? (
              <ul className="cambios-bitacora">
                {r.cambios.slice(0, 6).map((c: any) => (
                  <li key={c.campo}>
                    {c.campo}: <del>{valor(c.antes)}</del> → <ins>{valor(c.despues)}</ins>
                  </li>
                ))}
              </ul>
            ) : (
              r.detalle || '—'
            ),
        },
        { clave: 'ip', titulo: 'IP', render: (r) => r.ip || '—' },
      ]}
    />
  );
}

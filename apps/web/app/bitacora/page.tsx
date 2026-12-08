'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, fechaHora, ref } from '@/lib/formato';

export default function BitacoraPage() {
  return (
    <CrudPage
      titulo="Bitácora"
      descripcion="Quién creó, editó, desactivó o inició sesión, y cuándo. No se edita ni se borra."
      endpoint="/bitacora"
      singular="registro"
      puedeCrear={false}
      busqueda={false}
      ordenamiento={false}
      puedeEditar={false}
      puedeDesactivar={false}
      filtro={{ clave: 'accion', opciones: ['crear', 'editar', 'desactivar', 'login'] }}
      columnas={[
        { clave: 'fecha', titulo: 'Fecha', render: (r) => fechaHora(r.fecha) },
        { clave: 'usuarioId', titulo: 'Usuario', render: (r) => ref(r.usuarioId) },
        { clave: 'accion', titulo: 'Acción', render: (r) => etiqueta(r.accion) },
        { clave: 'tabla', titulo: 'Tabla' },
        { clave: 'registroId', titulo: 'Registro', render: (r) => <code>{String(r.registroId ?? '—').slice(-8)}</code> },
      ]}
    />
  );
}

'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, fecha, ref } from '@/lib/formato';
import { api } from '@/lib/api';

export default function UsuariosPage() {
  return (
    <CrudPage
      titulo="Usuarios"
      descripcion="Cuentas del sistema. Las contraseñas se guardan cifradas con bcrypt."
      endpoint="/usuarios"
      singular="usuario"
      filtro={{ clave: 'estado', opciones: ['pendiente', 'activo', 'inactivo'] }}
      inicial={{ estado: 'activo' }}
      columnas={[
        { clave: 'nombre', titulo: 'Nombre' },
        { clave: 'email', titulo: 'Email' },
        { clave: 'rolId', titulo: 'Rol', render: (r) => etiqueta(ref(r.rolId)) },
        { clave: 'createdAt', titulo: 'Creado', render: (r) => fecha(r.createdAt) },
        { clave: 'estado', titulo: 'Estado' },
      ]}
      campos={[
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true },
        { clave: 'email', etiqueta: 'Email', tipo: 'email', requerido: true },
        { clave: 'password', etiqueta: 'Contraseña', tipo: 'password', ayuda: 'Mínimo 6 caracteres. Al editar, déjala vacía para no cambiarla.' },
        { clave: 'rolId', etiqueta: 'Rol', tipo: 'ref', endpoint: '/roles', mostrar: (r: any) => etiqueta(r.nombre), requerido: true },
        { clave: 'estado', etiqueta: 'Estado', tipo: 'select', opciones: ['pendiente', 'activo', 'inactivo'] },
      ]}
      acciones={(r, ctx) =>
        r.estado === 'pendiente' ? (
          <button
            className="boton-texto fuerte"
            onClick={async () => {
              await api(`/usuarios/${r._id}`, { method: 'PATCH', body: { estado: 'activo' } });
              ctx.avisar(`${r.nombre} aprobado`);
              ctx.recargar();
            }}
          >
            Aprobar
          </button>
        ) : null
      }
    />
  );
}

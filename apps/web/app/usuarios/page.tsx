'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { textoGeo } from '@/components/ui/campos';
import { etiqueta, fecha, ref } from '@/lib/formato';
import { api } from '@/lib/api';
import { PATRONES } from '@/lib/validacion';
import { useSesion } from '@/lib/sesion';

export default function UsuariosPage() {
  const { usuario } = useSesion();
  return (
    <CrudPage
      puedeDesactivar={(r) => r._id !== usuario?._id}
      titulo="Usuarios"
      descripcion="Cuentas del sistema. Las contraseñas se guardan cifradas con bcrypt."
      endpoint="/usuarios"
      singular="usuario"
      filtro={{ clave: 'estado', opciones: ['pendiente', 'activo', 'inactivo'] }}
      inicial={{ estado: 'activo' }}
      columnas={[
        { clave: 'nombre', ordenable: true, titulo: 'Nombre' },
        { clave: 'email', ordenable: true, titulo: 'Email' },
        { clave: 'rolId', titulo: 'Rol', render: (r) => etiqueta(ref(r.rolId)) },
        { clave: 'createdAt', titulo: 'Creado', render: (r) => fecha(r.createdAt) },
        { clave: 'estado', ordenable: true, titulo: 'Estado' },
        { clave: 'geo', titulo: 'Departamento', render: (r) => textoGeo(r.geo) },
      ]}
      validar={(v, modo) => {
        const errs: Record<string, string> = {};
        const clave = String(v.password ?? '');
        if (modo === 'crear' && !clave) errs.password = 'La contraseña es obligatoria al crear un usuario';
        return errs;
      }}
      campos={[
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, patron: PATRONES.nombre },
        { clave: 'email', etiqueta: 'Email', tipo: 'email', requerido: true },
        { clave: 'password', etiqueta: 'Contraseña', tipo: 'password', ayuda: 'Mínimo 8 caracteres con letras y números. Al editar, déjala vacía para no cambiarla.' },
        { clave: 'rolId', etiqueta: 'Rol', tipo: 'ref', endpoint: '/roles', mostrar: (r: any) => etiqueta(r.nombre), requerido: true },
        { clave: 'estado', etiqueta: 'Estado', tipo: 'select', opciones: ['pendiente', 'activo', 'inactivo'] },
        { clave: 'geo', etiqueta: 'Dónde trabaja (departamento)', tipo: 'ubicacion' },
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

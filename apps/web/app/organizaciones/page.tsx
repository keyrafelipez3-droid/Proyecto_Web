'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { textoGeo } from '@/components/ui/campos';
import { etiqueta, fecha, num } from '@/lib/formato';
import Link from 'next/link';
import { api } from '@/lib/api';
import { PATRONES } from '@/lib/validacion';

export default function OrganizacionesPage() {
  return (
    <CrudPage
      titulo="Organizaciones"
      descripcion="Hogares, asilos, comedores y centros de acogida. Solo las verificadas pueden pedir alimentos."
      endpoint="/organizaciones"
      filtroDepartamento
      singular="organización"
      filtro={{ clave: 'estado', opciones: ['pendiente', 'verificada', 'inactiva'] }}
      columnas={[
        { clave: 'nombre', ordenable: true, titulo: 'Nombre', texto: (r) => r.nombre, render: (r) => <Link href={`/organizaciones/${r._id}`} title="Ver detalle e historial">{r.nombre}</Link> },
        { clave: 'tipo', titulo: 'Tipo', render: (r) => etiqueta(r.tipo) },
        { clave: 'zona', titulo: 'Zona' },
        { clave: 'geo', titulo: 'Departamento', render: (r) => textoGeo(r.geo), csv: (r) => textoGeo(r.geo) },
        { clave: 'responsable.nombre', titulo: 'Responsable' },
        { clave: 'personasAtendidas', titulo: 'Personas', render: (r) => num(r.personasAtendidas) },
        { clave: 'estado', ordenable: true, titulo: 'Estado' },
        { clave: 'proximaVisita', titulo: 'Próxima visita', render: (r) => (r.proximaVisita ? <span className={new Date(r.proximaVisita) < new Date() ? 'error-texto' : undefined}>{fecha(r.proximaVisita)}</span> : 'Sin visita') },
        { clave: 'documentoVence', titulo: 'Documento vence', render: (r) => (r.documentoVence ? <span className={new Date(r.documentoVence) < new Date() ? 'error-texto' : undefined}>{fecha(r.documentoVence)}</span> : '—') },
        {
          clave: 'documentoId',
          titulo: 'Respaldo',
          csv: (r) => r.documentoId?.url,
          render: (r) =>
            r.documentoId?.url ? (
              <a href={r.documentoId.url} target="_blank" rel="noreferrer">
                Ver
              </a>
            ) : (
              '—'
            ),
        },
      ]}
      campos={[
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'text', requerido: true, patron: PATRONES.nombre },
        { clave: 'tipo', etiqueta: 'Tipo', tipo: 'select', opciones: ['hogar', 'asilo', 'comedor', 'acogida', 'otro'], requerido: true },
        { clave: 'zona', etiqueta: 'Zona', tipo: 'text' },
        { clave: 'geo', etiqueta: 'Ubicación en Bolivia', tipo: 'ubicacion' },
        { clave: 'responsable.nombre', etiqueta: 'Responsable', tipo: 'text' },
        { clave: 'responsable.telefono', etiqueta: 'Teléfono del responsable', tipo: 'text', patron: PATRONES.telefono },
        { clave: 'personasAtendidas', etiqueta: 'Personas atendidas', tipo: 'number', min: 0, entero: true, requerido: true },
        { clave: 'documentoId', etiqueta: 'Respaldo de la verificación (personería, acta o foto)', tipo: 'archivo', tabla: 'organizaciones', aceptar: '.pdf,.docx,.jpg,.jpeg,.png' },
        { clave: 'documentoVence', etiqueta: 'El documento vence el', tipo: 'date', ayuda: 'Personería, licencia de funcionamiento o acta: se avisa 30 días antes.' },
        { clave: 'capacitadoNombre', etiqueta: 'Persona capacitada en manipulación de alimentos', tipo: 'text', maxLargo: 100 },
        { clave: 'capacitadoCurso', etiqueta: 'Curso o certificado', tipo: 'text', maxLargo: 120, placeholder: 'Ej. Manipulación de alimentos – SEDES' },
        { clave: 'capacitadoVence', etiqueta: 'El certificado vence el', tipo: 'date' },
      ]}
      acciones={(r, ctx) => (
        <>
          <Link className="boton-texto" href={`/visitas?organizacionId=${r._id}`}>
            Visitas
          </Link>
          {r.estado === 'pendiente' ? (
            <button
              className="boton-texto fuerte"
              title="Lo recomendable es verificarla con una visita (checklist). Este botón es para casos ya revisados."
              onClick={async () => {
                try {
                  await api(`/organizaciones/${r._id}`, { method: 'PATCH', body: { estado: 'verificada' } });
                  ctx.avisar(`${r.nombre} verificada`);
                  ctx.recargar();
                } catch (e) {
                  ctx.avisar(`No se pudo verificar: ${(e as Error).message}`);
                }
              }}
            >
              Verificar
            </button>
          ) : null}
        </>
      )}
    />
  );
}

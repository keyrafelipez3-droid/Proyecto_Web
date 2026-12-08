'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, fecha } from '@/lib/formato';

export default function ArchivosPage() {
  return (
    <CrudPage
      titulo="Archivos"
      descripcion="Biblioteca de evidencias asociadas a donaciones, compras, convenios y entregas. Los archivos se adjuntan desde cada operación; aquí se consultan y administran."
      endpoint="/archivos"
      singular="archivo"
      filtro={{ clave: 'tipo', opciones: ['documento', 'planilla', 'imagen', 'video'] }}
      puedeEditar={false}
      columnas={[
        { clave: 'createdAt', titulo: 'Fecha', render: (r) => fecha(r.createdAt) },
        { clave: 'nombreOriginal', titulo: 'Nombre' },
        { clave: 'tipo', titulo: 'Tipo', render: (r) => etiqueta(r.tipo) },
        { clave: 'formato', titulo: 'Formato' },
        { clave: 'tamanoBytes', titulo: 'Tamaño', render: (r) => `${(r.tamanoBytes / 1024).toFixed(0)} KB` },
        { clave: 'tabla', titulo: 'Tabla' },
        { clave: 'url', titulo: 'Ver', render: (r) => <a href={r.url} target="_blank" rel="noreferrer">Abrir</a> },
      ]}
      puedeCrear={false}
    />
  );
}

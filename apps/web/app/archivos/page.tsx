'use client';

import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, fecha } from '@/lib/formato';

export default function ArchivosPage() {
  return (
    <CrudPage
      titulo="Archivos"
      descripcion="Documentos, planillas, fotos y videos subidos (pdf, docx, xlsx, jpg, png hasta 10 MB; mp4 hasta 100 MB)."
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

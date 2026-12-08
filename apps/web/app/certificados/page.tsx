'use client';

import { Download } from 'lucide-react';
import { CrudPage } from '@/components/ui/CrudPage';
import { etiqueta, fechaHora } from '@/lib/formato';
import { descargarCertificado, logros, type Certificado } from '@/lib/certificadoPdf';

export default function CertificadosPage() {
  return (
    <CrudPage
      titulo="Certificados de reconocimiento"
      descripcion="Certificados que donantes y voluntarios descargaron desde su cuenta. Cada uno guarda las cifras del día en que se emitió y se puede verificar con su código en la página pública «Quienes ayudan»."
      endpoint="/certificados"
      singular="certificado"
      puedeCrear={false}
      puedeEditar={false}
      puedeDesactivar={false}
      filtro={{ clave: 'tipo', opciones: ['donante', 'voluntario'] }}
      columnas={[
        { clave: 'emitido', titulo: 'Emitido', ordenable: false, render: (r) => fechaHora(r.emitido) },
        { clave: 'nombre', titulo: 'A nombre de', ordenable: false, render: (r) => <strong>{r.nombre}</strong> },
        { clave: 'tipo', titulo: 'Tipo', ordenable: false, render: (r) => etiqueta(r.tipo) },
        {
          clave: 'datos',
          titulo: 'Reconoce',
          ordenable: false,
          render: (r) =>
            logros(r as unknown as Certificado)
              .map((l) => `${l.cifra} ${l.texto}`)
              .join(' · ') || '—',
        },
        { clave: 'codigo', titulo: 'Código', ordenable: false, render: (r) => <code>{r.codigo}</code> },
      ]}
      acciones={(r) => (
        <button type="button" className="boton-texto con-icono" onClick={() => descargarCertificado(r as unknown as Certificado)}>
          <Download aria-hidden size={14} /> PDF
        </button>
      )}
    />
  );
}

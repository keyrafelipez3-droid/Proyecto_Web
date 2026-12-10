'use client';

import { useEffect, useState } from 'react';
import { CrudPage } from '@/components/ui/CrudPage';
import type { Campo } from '@/components/ui/campos';
import { fecha, hoy, ref } from '@/lib/formato';
import { PUNTOS_VISITA } from '@/lib/visitas';
import { useSesion } from '@/lib/sesion';

const campos: Campo[] = [
  { clave: 'organizacionId', etiqueta: 'Organización', tipo: 'ref', endpoint: '/organizaciones?limit=100', requerido: true },
  { clave: 'fecha', etiqueta: 'Fecha de la visita', tipo: 'date', requerido: true, noFutura: true },
  ...PUNTOS_VISITA.map((p) => ({ clave: `lista.${p.clave}`, etiqueta: p.texto, tipo: 'checkbox' as const })),
  {
    clave: 'resultado',
    etiqueta: 'Resultado',
    tipo: 'select',
    opciones: ['aprobada', 'observada', 'suspendida'],
    requerido: true,
    ayuda: 'Aprobada = verificada por 12 meses. Observada = debe corregir (nueva visita en 3 meses). Suspendida = no recibe hasta una nueva visita.',
  },
  { clave: 'observaciones', etiqueta: 'Qué debe corregir / observaciones', tipo: 'textarea' },
  { clave: 'proximaVisita', etiqueta: 'Próxima visita', tipo: 'date', maxDiasFuturos: 800, ayuda: 'Vacío = 12 meses si se aprueba, 3 si queda observada.' },
  { clave: 'archivos', etiqueta: 'Fotos o acta de la visita', tipo: 'archivos', tabla: 'visitas', aceptar: '.jpg,.jpeg,.png,.pdf' },
];

export default function VisitasPage() {
  const { usuario } = useSesion();
  const [organizacionId, setOrganizacionId] = useState('');
  useEffect(() => setOrganizacionId(new URLSearchParams(window.location.search).get('organizacionId') ?? ''), []);

  return (
    <CrudPage
      titulo="Visitas de monitoreo"
      descripcion="Visita a cada organización al menos una vez al año con la lista de chequeo (Feeding America / GFN). Una organización que cobra o discrimina no se aprueba."
      endpoint="/visitas"
      singular="visita"
      filtrosFijos={{ organizacionId }}
      filtro={{ clave: 'resultado', opciones: ['aprobada', 'observada', 'suspendida'] }}
      inicial={{ fecha: hoy(), resultado: 'aprobada', lista: Object.fromEntries(PUNTOS_VISITA.map((p) => [p.clave, true])) }}
      puedeEditar={false}
      puedeDesactivar={() => usuario?.rol === 'administrador'}
      columnas={[
        { clave: 'fecha', titulo: 'Fecha', render: (r) => fecha(r.fecha) },
        { clave: 'organizacionId', titulo: 'Organización', render: (r) => ref(r.organizacionId) },
        {
          clave: 'lista',
          titulo: 'Cumple',
          ordenable: false,
          render: (r) => {
            const fallan = PUNTOS_VISITA.filter((p) => !r.lista?.[p.clave]);
            return (
              <span title={fallan.map((p) => `✘ ${p.texto}`).join('\n') || 'Todo en orden'}>
                {PUNTOS_VISITA.length - fallan.length} de {PUNTOS_VISITA.length}
              </span>
            );
          },
        },
        { clave: 'resultado', titulo: 'Resultado', render: (r) => <span className={`estado estado-${r.resultado === 'aprobada' ? 'ok' : r.resultado === 'observada' ? 'atencion' : 'peligro'}`}>{r.resultado}</span> },
        { clave: 'proximaVisita', titulo: 'Próxima', render: (r) => fecha(r.proximaVisita) },
        { clave: 'responsableId', titulo: 'Visitó', render: (r) => ref(r.responsableId) },
        { clave: 'observaciones', titulo: 'Observaciones', ordenable: false, render: (r) => r.observaciones || '—' },
      ]}
      campos={campos}
      preparar={(v) => ({ ...v, lista: Object.fromEntries(PUNTOS_VISITA.map((p) => [p.clave, Boolean(v.lista?.[p.clave])])) })}
      validar={(v) => {
        const errs: Record<string, string> = {};
        if (v.resultado === 'aprobada' && !v.lista?.sinCobro) errs['lista.sinCobro'] = 'No se puede aprobar si cobra o vende los alimentos';
        if (v.resultado === 'aprobada' && !v.lista?.sinDiscriminacion) errs['lista.sinDiscriminacion'] = 'No se puede aprobar si discrimina';
        if (v.resultado !== 'aprobada' && !String(v.observaciones ?? '').trim()) errs.observaciones = 'Escribe qué debe corregir';
        return errs;
      }}
    />
  );
}

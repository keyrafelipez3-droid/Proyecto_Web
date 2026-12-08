'use client';

import { useEffect, useState } from 'react';
import { CrudPage } from '@/components/ui/CrudPage';
import { api } from '@/lib/api';
import { fechaHora, ref } from '@/lib/formato';

function EstadoCamaras({ version }: { version: number }) {
  const [camaras, setCamaras] = useState<any[] | null>(null);
  useEffect(() => {
    api<any[]>('/temperaturas/estado').then(setCamaras).catch(() => setCamaras([]));
  }, [version]);
  if (!camaras) return null;
  if (camaras.length === 0) return <p className="ayuda">No hay ubicaciones refrigeradas ni congeladas activas.</p>;
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' });
  return (
    <div className="tarjetas">
      {camaras.map((c) => {
        const dia = c.ultimo ? new Date(c.ultimo.fecha).toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' }) : null;
        const malo = !c.ultimo || c.ultimo.fueraDeRango || dia !== hoy;
        return (
          <div key={c.ubicacionId} className={`tarjeta ${malo ? 'alerta-frio' : 'ok-frio'}`}>
            <span className="tarjeta-valor">{c.ultimo ? `${c.ultimo.valor} °C` : 'Sin registro'}</span>
            <span className="tarjeta-titulo">
              {c.nombre} · rango {c.rango}
            </span>
            <span className="tarjeta-titulo">
              {c.ultimo ? `Último: ${fechaHora(c.ultimo.fecha)}` : ''}
              {c.ultimo?.fueraDeRango ? ' · FUERA DE RANGO' : dia !== hoy ? ' · Falta medir hoy' : ''}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function TemperaturasPage() {
  return (
    <CrudPage
      titulo="Temperaturas de cámaras y congeladores"
      descripcion="Cadena de frío: medir al menos dos veces al día (mañana y tarde). Refrigerado 0 a 5 °C, congelado -18 °C o menos. Si sale del rango hay que anotar qué se hizo; la coordinación recibe un aviso."
      endpoint="/temperaturas"
      singular="registro de temperatura"
      puedeEditar={false}
      puedeDesactivar={false}
      encabezado={({ version }) => <EstadoCamaras version={version} />}
      columnas={[
        { clave: 'fecha', titulo: 'Fecha y hora', ordenable: false, render: (r) => fechaHora(r.fecha) },
        { clave: 'ubicacionId', titulo: 'Cámara', ordenable: false, render: (r) => ref(r.ubicacionId) },
        { clave: 'valor', titulo: 'Temperatura', ordenable: false, render: (r) => <strong className={r.fueraDeRango ? 'error-texto' : undefined}>{r.valor} °C</strong> },
        { clave: 'motivo', titulo: 'Estado', ordenable: false, render: (r) => (r.fueraDeRango ? r.motivo ?? 'Fuera de rango' : 'En rango') },
        { clave: 'accion', titulo: 'Qué se hizo', ordenable: false, render: (r) => r.accion || '—' },
        { clave: 'responsableId', titulo: 'Midió', ordenable: false, render: (r) => ref(r.responsableId) },
      ]}
      campos={[
        {
          clave: 'ubicacionId',
          etiqueta: 'Cámara fría o congelador',
          tipo: 'ref',
          endpoint: '/ubicaciones?activo=true',
          mostrar: (u: any) => `${u.nombre} (${u.conservacion})`,
          requerido: true,
        },
        { clave: 'valor', etiqueta: 'Temperatura (°C)', tipo: 'number', min: -60, max: 60, paso: 0.1, requerido: true },
        { clave: 'accion', etiqueta: 'Si está fuera de rango: qué se hizo', tipo: 'textarea', ayuda: 'Ej. se cerró la puerta, se movieron los lácteos a otra cámara, se llamó al técnico.' },
      ]}
    />
  );
}

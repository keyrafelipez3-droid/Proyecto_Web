'use client';

import { useId, useState } from 'react';
import { LocateFixed, MapPin, X } from 'lucide-react';
import { ALTO, ANCHO, DEPARTAMENTOS, departamentoDe, desproyectar, proyectar } from '@/components/graficos/bolivia';
import '@/components/graficos/graficos.css';

export interface Geo {
  departamento?: string;
  municipio?: string;
  lat?: number;
  lng?: number;
}

/* Elegir dónde está algo en Bolivia: departamento (obligatorio para el mapa) y, si se quiere, el punto exacto */
export function CampoUbicacion({ valor, onChange, etiqueta, ayuda }: { valor: Geo | undefined; onChange: (v: Geo) => void; etiqueta: string; ayuda?: string }) {
  const id = useId();
  const g = valor ?? {};
  const [aviso, setAviso] = useState('');
  const conPunto = typeof g.lat === 'number' && typeof g.lng === 'number';
  const [px, py] = conPunto ? proyectar(g.lng!, g.lat!) : [0, 0];

  const marcar = (lng: number, lat: number) => {
    const dep = departamentoDe(lng, lat);
    if (!dep) {
      setAviso('Ese punto está fuera de Bolivia.');
      return;
    }
    setAviso('');
    onChange({ ...g, departamento: dep.id, lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 });
  };

  const alTocar = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    const [lng, lat] = desproyectar(p.x, p.y);
    marcar(lng, lat);
  };

  const miUbicacion = () => {
    if (!navigator.geolocation) return setAviso('Tu navegador no permite saber la ubicación.');
    setAviso('Buscando tu ubicación…');
    navigator.geolocation.getCurrentPosition(
      (pos) => marcar(pos.coords.longitude, pos.coords.latitude),
      () => setAviso('No se pudo obtener tu ubicación. Toca el mapa para marcarla.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <fieldset className="campo campo-ubicacion">
      <legend className="campo-etiqueta">{etiqueta}</legend>
      <div className="ubic-filas">
        <label className="ubic-control">
          <span>Departamento</span>
          <select
            id={`${id}-d`}
            value={g.departamento ?? ''}
            onChange={(e) => {
              const dep = e.target.value || undefined;
              const sigue = conPunto && departamentoDe(g.lng!, g.lat!)?.id === dep;
              onChange({ ...g, departamento: dep, ...(sigue ? {} : { lat: undefined, lng: undefined }) });
            }}
          >
            <option value="">— Elegir —</option>
            {DEPARTAMENTOS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="ubic-control">
          <span>Municipio o ciudad</span>
          <input value={g.municipio ?? ''} maxLength={80} placeholder="Ej.: El Alto" onChange={(e) => onChange({ ...g, municipio: e.target.value })} />
        </label>
      </div>
      <div className="ubic-mapa">
        <svg viewBox={`-10 -10 ${ANCHO + 20} ${ALTO + 20}`} onClick={alTocar} role="img" aria-label="Mapa de Bolivia: toca para marcar el punto">
          <g className="ubic-sombra" aria-hidden>
            {DEPARTAMENTOS.map((d) => (
              <path key={d.id} d={d.d} />
            ))}
          </g>
          {DEPARTAMENTOS.map((d) => (
            <path key={d.id} d={d.d} className={`ubic-dep${g.departamento === d.id ? ' activo' : ''}`}>
              <title>{d.nombre}</title>
            </path>
          ))}
          {conPunto ? (
            <g className="ubic-pin" transform={`translate(${px} ${py}) scale(1.7)`}>
              <ellipse cx="0" cy="2" rx="9" ry="4" className="ubic-pin-sombra" />
              <path d="M0 0 C -6 -12 -16 -18 -16 -30 A16 16 0 1 1 16 -30 C 16 -18 6 -12 0 0 Z" />
              <circle cx="0" cy="-30" r="6" fill="#fff" />
            </g>
          ) : null}
        </svg>
        <div className="ubic-acciones">
          <button type="button" className="boton secundario" onClick={miUbicacion}>
            <LocateFixed size={18} aria-hidden /> Usar mi ubicación
          </button>
          {conPunto ? (
            <button type="button" className="boton-texto" onClick={() => onChange({ ...g, lat: undefined, lng: undefined })}>
              <X size={16} aria-hidden /> Quitar punto
            </button>
          ) : null}
        </div>
        <p className="ubic-ayuda" aria-live="polite">
          {aviso ||
            (conPunto ? (
              <>
                <MapPin size={14} aria-hidden /> Punto marcado en {DEPARTAMENTOS.find((d) => d.id === g.departamento)?.nombre}.
              </>
            ) : (
              ayuda ?? 'Toca el mapa para marcar el lugar exacto (opcional).'
            ))}
        </p>
      </div>
    </fieldset>
  );
}

export const textoUbicacion = (g: Geo | undefined) => {
  if (!g?.departamento) return '—';
  const dep = DEPARTAMENTOS.find((d) => d.id === g.departamento)?.nombre ?? g.departamento;
  return [g.municipio, dep].filter(Boolean).join(', ') + (typeof g.lat === 'number' ? ' (punto en el mapa)' : '');
};

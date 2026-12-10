'use client';

import { useEffect, useState } from 'react';
import { api, Pagina, subirArchivo } from '@/lib/api';
import { etiqueta, leer } from '@/lib/formato';
import dynamic from 'next/dynamic';
import type { Geo } from './CampoUbicacion';

/* El mapa pesa: se carga solo en los formularios que lo usan */
const CampoUbicacion = dynamic(() => import('./CampoUbicacion').then((m) => m.CampoUbicacion), {
  ssr: false,
  loading: () => <div className="campo esqueleto" style={{ height: 120 }} />,
});

export const DEPTOS: Record<string, string> = { BE: 'Beni', CH: 'Chuquisaca', CB: 'Cochabamba', LP: 'La Paz', OR: 'Oruro', PA: 'Pando', PT: 'Potosí', SC: 'Santa Cruz', TJ: 'Tarija' };
export const textoGeo = (g: unknown) => {
  const v = g as Geo | undefined;
  if (!v?.departamento) return '—';
  return [v.municipio, DEPTOS[v.departamento] ?? v.departamento].filter(Boolean).join(', ') + (typeof v.lat === 'number' ? ' · punto en el mapa' : '');
};

export type Campo =
  | {
      clave: string;
      etiqueta: string;
      tipo: 'text' | 'textarea';
      requerido?: boolean;
      ayuda?: string;
      patron?: { re: RegExp; mensaje: string };
      maxLargo?: number;
      placeholder?: string;
    }
  | { clave: string; etiqueta: string; tipo: 'email' | 'password'; requerido?: boolean; ayuda?: string; placeholder?: string }
  | { clave: string; etiqueta: string; tipo: 'date'; requerido?: boolean; ayuda?: string; noFutura?: boolean; maxDiasFuturos?: number }
  | {
      clave: string;
      etiqueta: string;
      tipo: 'number';
      requerido?: boolean;
      min?: number;
      max?: number;
      paso?: number;
      entero?: boolean;
      positivo?: boolean;
      ayuda?: string;
    }
  | { clave: string; etiqueta: string; tipo: 'checkbox'; ayuda?: string }
  | { clave: string; etiqueta: string; tipo: 'select'; opciones: string[]; requerido?: boolean; ayuda?: string }
  | {
      clave: string;
      etiqueta: string;
      tipo: 'ref';
      endpoint: string;
      mostrar?: (o: Record<string, unknown>) => string;
      requerido?: boolean;
      ayuda?: string;
    }
  | { clave: string; etiqueta: string; tipo: 'archivo'; tabla: string; aceptar?: string; ayuda?: string }
  | { clave: string; etiqueta: string; tipo: 'archivos'; tabla: string; aceptar?: string; ayuda?: string }
  | { clave: string; etiqueta: string; tipo: 'lista'; subcampos: Campo[]; ayuda?: string; minimo?: number }
  | { clave: string; etiqueta: string; tipo: 'ubicacion'; ayuda?: string };

type Valores = Record<string, unknown>;

const cacheRefs = new Map<string, Promise<Record<string, unknown>[]>>();
const nombresRef = new Map<string, string>();

export const nombreDeRef = (id: unknown) => (typeof id === 'string' ? nombresRef.get(id) : undefined);

function useOpciones(endpoint: string) {
  const [opciones, setOpciones] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    if (!cacheRefs.has(endpoint)) {
      const sep = endpoint.includes('?') ? '&' : '?';
      // La API entrega como máximo 100 por página: se piden todas las páginas para que la lista
      // no se corte (con más de 100 productos o donantes, los últimos no se podían elegir).
      const todas = async () => {
        const filas: Record<string, unknown>[] = [];
        for (let page = 1; page <= 20; page++) {
          const r = await api<Pagina<Record<string, unknown>>>(`${endpoint}${sep}limit=100&page=${page}`);
          filas.push(...r.data);
          if (filas.length >= r.total || r.data.length === 0) break;
        }
        return filas;
      };
      cacheRefs.set(
        endpoint,
        todas()
          .catch(() => {
            cacheRefs.delete(endpoint);
            return [];
          }),
      );
    }
    cacheRefs.get(endpoint)!.then(setOpciones);
  }, [endpoint]);
  return opciones;
}

export const limpiarCacheRefs = () => cacheRefs.clear();

function SelectRef({
  campo,
  valor,
  onChange,
}: {
  campo: Extract<Campo, { tipo: 'ref' }>;
  valor: unknown;
  onChange: (v: string) => void;
}) {
  const opciones = useOpciones(campo.endpoint);
  const mostrar = campo.mostrar ?? ((o) => String(o.nombre ?? o.codigo ?? o._id));
  useEffect(() => {
    opciones.forEach((o) => nombresRef.set(String(o._id), mostrar(o)));
  }, [opciones, mostrar]);
  return (
    <select value={String(valor ?? '')} onChange={(e) => onChange(e.target.value)} required={campo.requerido}>
      <option value="">— Elegir —</option>
      {opciones.map((o) => (
        <option key={String(o._id)} value={String(o._id)}>
          {mostrar(o)}
        </option>
      ))}
    </select>
  );
}

function SubirArchivo({
  campo,
  valor,
  onChange,
}: {
  campo: Extract<Campo, { tipo: 'archivo' | 'archivos' }>;
  valor: unknown;
  onChange: (v: unknown) => void;
}) {
  const [estado, setEstado] = useState<string>('');
  const multiple = campo.tipo === 'archivos';
  const ids = multiple ? ((valor as string[]) ?? []) : valor ? [valor as string] : [];
  return (
    <div className="subida">
      <input
        type="file"
        accept={campo.aceptar ?? '.pdf,.docx,.xlsx,.jpg,.jpeg,.png,.mp4'}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setEstado('Subiendo…');
          try {
            const r = await subirArchivo(f, campo.tabla);
            onChange(multiple ? [...ids, r._id] : r._id);
            setEstado(`✓ ${f.name}`);
          } catch (err) {
            setEstado(`✘ ${(err as Error).message}`);
          }
          e.target.value = '';
        }}
      />
      <span className={estado.startsWith('✘') ? 'error-texto' : 'ayuda'}>
        {estado || (ids.length ? `${ids.length} archivo(s) adjunto(s)` : 'Sin archivo')}
      </span>
    </div>
  );
}

export function CampoFormulario({
  campo,
  valores,
  cambiar,
  errores = {},
  prefijo = '',
}: {
  campo: Campo;
  valores: Valores;
  cambiar: (clave: string, valor: unknown) => void;
  errores?: Record<string, string>;
  prefijo?: string;
}) {
  const valor = leer(valores, campo.clave);
  const error = errores[`${prefijo}${campo.clave}`];
  if (campo.tipo === 'ubicacion') {
    return <CampoUbicacion etiqueta={campo.etiqueta} ayuda={campo.ayuda} valor={valor as Geo | undefined} onChange={(v) => cambiar(campo.clave, v)} />;
  }
  let control: React.ReactNode;
  switch (campo.tipo) {
    case 'textarea':
      control = (
        <textarea value={String(valor ?? '')} onChange={(e) => cambiar(campo.clave, e.target.value)} rows={3} />
      );
      break;
    case 'number':
      control = (
        <input
          type="number"
          value={valor === undefined || valor === null ? '' : String(valor)}
          min={campo.min}
          max={campo.max}
          step={campo.paso ?? (campo.entero ? 1 : 'any')}
          required={campo.requerido}
          onChange={(e) => cambiar(campo.clave, e.target.value === '' ? undefined : Number(e.target.value))}
        />
      );
      break;
    case 'checkbox':
      control = (
        <input type="checkbox" checked={Boolean(valor)} onChange={(e) => cambiar(campo.clave, e.target.checked)} />
      );
      break;
    case 'select':
      control = (
        <select value={String(valor ?? '')} onChange={(e) => cambiar(campo.clave, e.target.value)} required={campo.requerido}>
          <option value="">— Elegir —</option>
          {campo.opciones.map((o) => (
            <option key={o} value={o}>
              {etiqueta(o)}
            </option>
          ))}
        </select>
      );
      break;
    case 'ref':
      control = <SelectRef campo={campo} valor={valor} onChange={(v) => cambiar(campo.clave, v)} />;
      break;
    case 'archivo':
    case 'archivos':
      control = <SubirArchivo campo={campo} valor={valor} onChange={(v) => cambiar(campo.clave, v)} />;
      break;
    case 'lista': {
      const filas = (valor as Valores[]) ?? [];
      control = (
        <div className="lista">
          {filas.map((fila, i) => (
            <div key={i} className="lista-fila">
              {campo.subcampos.map((sc) => (
                <CampoFormulario
                  key={sc.clave}
                  campo={sc}
                  errores={errores}
                  prefijo={`${prefijo}${campo.clave}.${i}.`}
                  valores={fila}
                  cambiar={(k, v) => {
                    const nuevas = filas.map((f, j) => (j === i ? { ...f, [k]: v } : f));
                    cambiar(campo.clave, nuevas);
                  }}
                />
              ))}
              <button type="button" className="boton-texto peligro" onClick={() => cambiar(campo.clave, filas.filter((_, j) => j !== i))}>
                Quitar
              </button>
            </div>
          ))}
          <button type="button" className="boton secundario" onClick={() => cambiar(campo.clave, [...filas, {}])}>
            + Agregar
          </button>
        </div>
      );
      break;
    }
    default:
      control = (
        <input
          type={campo.tipo}
          value={String(valor ?? '')}
          placeholder={'placeholder' in campo ? campo.placeholder : undefined}
          maxLength={'maxLargo' in campo ? campo.maxLargo : undefined}
          aria-invalid={Boolean(error)}
          onChange={(e) => cambiar(campo.clave, e.target.value)}
        />
      );
  }
  const requerido = 'requerido' in campo && campo.requerido;
  return (
    <label className={`campo campo-${campo.tipo} ${error ? 'con-error' : ''}`} data-campo={`${prefijo}${campo.clave}`}>
      <span className="campo-etiqueta">
        {campo.etiqueta}
        {requerido ? <b aria-hidden> *</b> : null}
      </span>
      {control}
      {error ? (
        <span className="error-campo" role="alert">
          {error}
        </span>
      ) : campo.ayuda ? (
        <span className="ayuda">{campo.ayuda}</span>
      ) : null}
    </label>
  );
}

export function aFormulario(registro: Valores, campos: Campo[]): Valores {
  const salida: Valores = {};
  const copiar = (origen: unknown, cs: Campo[], destino: Valores) => {
    for (const c of cs) {
      let v = leer(origen, c.clave);
      if (c.tipo === 'ref' && v && typeof v === 'object') v = (v as Valores)._id;
      if (c.tipo === 'date' && typeof v === 'string') v = v.slice(0, 10);
      if (c.tipo === 'archivo' && v && typeof v === 'object') v = (v as Valores)._id;
      if (c.tipo === 'archivos' && Array.isArray(v)) v = v.map((x) => (x && typeof x === 'object' ? (x as Valores)._id : x));
      if (c.tipo === 'lista' && Array.isArray(v)) {
        v = v.map((fila) => {
          const f: Valores = {};
          copiar(fila, c.subcampos, f);
          return f;
        });
      }
      if (v !== undefined) {
        const partes = c.clave.split('.');
        let d = destino;
        partes.slice(0, -1).forEach((p) => {
          d[p] = (d[p] as Valores) ?? {};
          d = d[p] as Valores;
        });
        d[partes[partes.length - 1]] = v;
      }
    }
  };
  copiar(registro, campos, salida);
  return salida;
}

export function limpiar(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(limpiar);
  if (v && typeof v === 'object') {
    const o: Valores = {};
    for (const [k, x] of Object.entries(v)) {
      const lx = limpiar(x);
      if (lx === '' || lx === undefined || lx === null) continue;
      if (typeof lx === 'object' && !Array.isArray(lx) && Object.keys(lx as object).length === 0) continue;
      o[k] = lx;
    }
    return o;
  }
  return v;
}

function valorLegible(c: Campo, v: unknown): string {
  if (v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)) return '—';
  switch (c.tipo) {
    case 'ref':
      return nombreDeRef(v) ?? 'Seleccionado';
    case 'checkbox':
      return v ? 'Sí' : 'No';
    case 'password':
      return '••••••••';
    case 'archivo':
      return '1 archivo adjunto';
    case 'archivos':
      return `${(v as unknown[]).length} archivo(s) adjunto(s)`;
    case 'date':
      return new Date(`${String(v).slice(0, 10)}T00:00:00`).toLocaleDateString('es-BO');
    case 'select':
      return etiqueta(v);
    case 'ubicacion':
      return textoGeo(v);
    case 'lista':
      return (v as Valores[])
        .map((fila) => c.subcampos.map((sc) => valorLegible(sc, leer(fila, sc.clave))).filter((x) => x !== '—').join(' · '))
        .join('\n');
    default:
      return String(v);
  }
}

export function Resumen({ campos, valores }: { campos: Campo[]; valores: Valores }) {
  return (
    <dl className="resumen">
      {campos.map((c) => (
        <div key={c.clave}>
          <dt>{c.etiqueta}</dt>
          <dd>{valorLegible(c, leer(valores, c.clave))}</dd>
        </div>
      ))}
    </dl>
  );
}

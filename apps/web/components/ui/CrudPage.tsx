'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api, Pagina } from '@/lib/api';
import { etiqueta, leer, nuevo } from '@/lib/formato';
import { crearExcel, descargar } from '@/lib/excel';
import { textoDeNodo } from '@/lib/textoNodo';
import { aFormulario, Campo, CampoFormulario, DEPTOS, limpiar, limpiarCacheRefs, Resumen } from './campos';
import { Estado } from './Estado';
import { Errores, validarCampos } from '@/lib/validacion';
import { useSesion } from '@/lib/sesion';
import { iconoDeRuta } from '@/lib/menu';
import { Ban, FileSpreadsheet, Pencil, Plus, Search, X } from 'lucide-react';

export type Registro = Record<string, any>;

export interface Columna {
  clave: string;
  titulo: string;
  ordenable?: boolean;
  render?: (r: Registro) => React.ReactNode;
  /** Valor para Excel cuando la celda dibuja algo que no es texto */
  texto?: (r: Registro) => string | number;
  /** false: no va al Excel (por ejemplo, enlaces a fotos) */
  exportar?: boolean;
  /** Igual que texto (nombre usado en la rama de Sebas) */
  csv?: (r: Registro) => string | number | null | undefined;
}

/** Filtro por otro registro (por ejemplo, donaciones de un donante). Se puede abrir con ?clave=id en la dirección. */
export interface FiltroRef {
  clave: string;
  etiqueta: string;
  endpoint: string;
  mostrar?: (r: Registro) => string;
}

interface Formulario {
  titulo: string;
  url: string;
  metodo: 'POST' | 'PATCH';
  campos: Campo[];
  valores: Registro;
  preparar?: (v: Registro) => Registro;
  validar?: (v: Registro) => Errores;
  pasos?: { titulo: string; campos: string[] }[];
}

export interface AccionesCtx {
  abrir: (f: Omit<Formulario, 'valores'> & { valores?: Registro }) => void;
  recargar: () => void;
  avisar: (texto: string) => void;
}

interface Props {
  titulo: string;
  descripcion?: string;
  endpoint: string;
  singular: string;
  columnas: Columna[];
  campos?: Campo[];
  inicial?: Registro;
  preparar?: (v: Registro) => Registro;
  validar?: (v: Registro, modo: 'crear' | 'editar') => Errores;
  puedeCrear?: boolean;
  puedeEditar?: boolean | ((r: Registro) => boolean);
  rolesEscritura?: string[];
  textoDesactivar?: string;
  puedeDesactivar?: boolean | ((r: Registro) => boolean);
  filtro?: { clave: string; opciones: string[] };
  /** Muestra el filtro por departamento (los endpoints con geo aceptan ?departamento=) */
  filtroDepartamento?: boolean;
  /** No ofrecer una búsqueda que el endpoint no implementa. */
  busqueda?: boolean;
  /** Solo las columnas marcadas ordenable=true muestran el control. */
  ordenamiento?: boolean;
  filtrosRef?: FiltroRef[];
  acciones?: (r: Registro, ctx: AccionesCtx) => React.ReactNode;
  encabezado?: (ctx: { version: number }) => React.ReactNode;
  /** Filtros que siempre se mandan al listar (ej. { organizacionId }) */
  filtrosFijos?: Record<string, string>;
}

export function CrudPage(props: Props) {
  const {
    titulo,
    descripcion,
    endpoint,
    singular,
    columnas,
    campos = [],
    inicial = {},
    puedeDesactivar: puedeDesactivarProp = true,
  } = props;
  const { usuario } = useSesion();
  const escribe = !props.rolesEscritura || usuario?.rol === 'administrador' || props.rolesEscritura.includes(usuario?.rol ?? '');
  const puedeCrear = escribe && (props.puedeCrear ?? true);
  const puedeEditar = escribe ? (props.puedeEditar ?? true) : false;
  const puedeDesactivar = escribe ? puedeDesactivarProp : false;
  const [pagina, setPagina] = useState<Pagina<Registro> | null>(null);
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState('');
  const [departamento, setDepartamento] = useState('');
  const [refs, setRefs] = useState<Record<string, string>>({});
  const [opcionesRef, setOpcionesRef] = useState<Record<string, Registro[]>>({});
  const [exportando, setExportando] = useState(false);
  const [orden, setOrden] = useState<{ campo: string; dir: 'asc' | 'desc' } | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [form, setForm] = useState<Formulario | null>(null);
  const [errorForm, setErrorForm] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [paso, setPaso] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [version, setVersion] = useState(0);

  const filtrosRef = props.filtrosRef;
  const claveFiltrosRef = filtrosRef?.map((f) => f.clave).join(',') ?? '';

  // Filtro inicial desde la dirección (por ejemplo /donaciones?donanteId=…) y opciones de cada filtro
  useEffect(() => {
    if (!filtrosRef?.length) return;
    const url = new URLSearchParams(window.location.search);
    const inicial = Object.fromEntries(filtrosRef.map((f) => [f.clave, url.get(f.clave) ?? '']).filter(([, v]) => v));
    if (Object.keys(inicial).length) setRefs(inicial);
    filtrosRef.forEach((f) =>
      api<Pagina<Registro>>(`${f.endpoint}${f.endpoint.includes('?') ? '&' : '?'}limit=100&orden=nombre&dir=asc`)
        .then((r) => setOpcionesRef((o) => ({ ...o, [f.clave]: r.data })))
        .catch(() => undefined),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveFiltrosRef]);

  const parametros = useCallback(() => {
    const params = new URLSearchParams();
    if (orden) {
      params.set('orden', orden.campo);
      params.set('dir', orden.dir);
    }
    if (q) params.set('q', q);
    if (filtro && props.filtro) params.set(props.filtro.clave, filtro);
    if (departamento && props.filtroDepartamento) params.set('departamento', departamento);
    Object.entries(props.filtrosFijos ?? {}).forEach(([k, v]) => v && params.set(k, v));
    Object.entries(refs).forEach(([k, v]) => v && params.set(k, v));
    return params;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, filtro, props.filtro, departamento, props.filtroDepartamento, orden, refs, JSON.stringify(props.filtrosFijos ?? {})]);

  const cargar = useCallback(async (signal: AbortSignal) => {
    setError('');
    const params = parametros();
    params.set('page', String(page));
    params.set('limit', '15');
    try {
      const resultado = await api<Pagina<Registro>>(`${endpoint}?${params}`, { signal });
      if (signal.aborted) return;
      // Después de desactivar el último registro de una página, vuelve a una página válida.
      const ultimaPagina = Math.max(1, Math.ceil(resultado.total / resultado.limit));
      if (page > ultimaPagina) { setPage(ultimaPagina); return; }
      setPagina(resultado);
    } catch (e) {
      if (!signal.aborted) {
        setPagina(null);
        setError((e as Error).message);
      }
    }
  }, [endpoint, page, parametros]);

  useEffect(() => {
    const controller = new AbortController();
    setPagina(null);
    const t = setTimeout(() => cargar(controller.signal), 250);
    return () => { clearTimeout(t); controller.abort(); };
  }, [cargar, version]);

  const recargar = () => setVersion((v) => v + 1);
  const avisar = (texto: string) => {
    setAviso(texto);
    setTimeout(() => setAviso(''), 4000);
  };

  /** Descarga en Excel todas las filas que coinciden con la búsqueda y los filtros (hasta 5000). */
  const exportar = async () => {
    setExportando(true);
    setError('');
    try {
      const filas: Registro[] = [];
      for (let p = 1; p <= 50; p++) {
        const params = parametros();
        params.set('page', String(p));
        params.set('limit', '100');
        const r = await api<Pagina<Registro>>(`${endpoint}?${params}`);
        filas.push(...r.data);
        if (filas.length >= r.total || r.data.length === 0) break;
      }
      const cols = columnas.filter((c) => c.exportar !== false);
      const valor = (c: Columna, r: Registro): string | number => {
        if (c.texto) return c.texto(r);
        if (c.csv) return c.csv(r) ?? '';
        if (!c.render) {
          const v = leer(r, c.clave);
          if (c.clave === 'estado' || c.clave === 'tipo') return etiqueta(v);
          return typeof v === 'number' ? v : v === undefined || v === null ? '' : String(v);
        }
        const t = textoDeNodo(c.render(r)).trim();
        return t === '—' ? '' : t;
      };
      const blob = crearExcel(
        titulo,
        cols.map((c) => c.titulo),
        filas.map((r) => cols.map((c) => valor(c, r))),
        `${titulo} · Banco de Alimentos de Bolivia`,
      );
      descargar(blob, `${titulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-')}-${new Date().toLocaleDateString('en-CA')}.xlsx`);
      avisar(`Se descargaron ${filas.length} fila(s) en Excel`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setExportando(false);
    }
  };

  const abrir: AccionesCtx['abrir'] = (f) => {
    setErrorForm('');
    setErrores({});
    setPaso(0);
    setForm({ ...f, valores: f.valores ?? {} });
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setErrorForm('');
    const todos = { ...validarCampos(form.campos, form.valores), ...(form.validar?.(form.valores) ?? {}) };
    const pasos = form.pasos;
    const delPaso = (i: number) => (k: string) => pasos![i].campos.some((c) => k === c || k.startsWith(`${c}.`));
    const marcar = (errs: Errores) => {
      setErrores(errs);
      setErrorForm(`Revisa ${Object.keys(errs).length === 1 ? 'el campo marcado' : 'los campos marcados'} en rojo.`);
      requestAnimationFrame(() => {
        const primero = document.querySelector<HTMLElement>('.modal .con-error input, .modal .con-error select, .modal .con-error textarea');
        primero?.focus();
      });
    };

    if (pasos && paso < pasos.length) {
      const errs = Object.fromEntries(Object.entries(todos).filter(([k]) => delPaso(paso)(k)));
      if (Object.keys(errs).length > 0) return marcar(errs);
      setErrores({});
      setPaso(paso + 1);
      return;
    }
    if (Object.keys(todos).length > 0) {
      if (pasos) {
        const destino = pasos.findIndex((_, i) => Object.keys(todos).some(delPaso(i)));
        if (destino >= 0) setPaso(destino);
      }
      return marcar(todos);
    }
    setErrores({});
    setGuardando(true);
    try {
      let cuerpo = limpiar(form.valores) as Registro;
      if (form.preparar) cuerpo = form.preparar(cuerpo);
      await api(form.url, { method: form.metodo, body: cuerpo });
      setForm(null);
      limpiarCacheRefs();
      avisar('Guardado correctamente');
      recargar();
    } catch (err) {
      setErrorForm((err as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const [porDesactivar, setPorDesactivar] = useState<Registro | null>(null);
  const verbo = props.textoDesactivar ?? 'Desactivar';

  useEffect(() => {
    if (!form && !porDesactivar) return;
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setForm(null);
      setPorDesactivar(null);
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [form, porDesactivar]);

  const desactivar = async (r: Registro) => {
    setPorDesactivar(null);
    try {
      await api(`${endpoint}/${r._id}/desactivar`, { method: 'PATCH' });
      avisar(`${verbo === 'Desactivar' ? 'Registro desactivado' : 'Registro actualizado'}`);
      recargar();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const ctx: AccionesCtx = { abrir, recargar, avisar };
  const totalPaginas = pagina ? Math.max(1, Math.ceil(pagina.total / pagina.limit)) : 1;
  const inactivo = (r: Registro) =>
    r.activo === false || ['inactivo', 'inactiva', 'cerrada', 'reemplazado', 'cancelada', 'rechazada'].includes(r.estado);

  const Icono = iconoDeRuta(endpoint);
  const mostrarAcciones = Boolean(props.acciones || (puedeEditar !== false && campos.length > 0) || puedeDesactivar !== false);

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div className="titulo-con-icono">
          {Icono ? (
            <span className="icono-pagina" aria-hidden>
              <Icono size={24} />
            </span>
          ) : null}
          <div>
            <h1>{titulo}</h1>
            {descripcion ? <p className="descripcion">{descripcion}</p> : null}
          </div>
        </div>
        {puedeCrear && campos.length > 0 ? (
          <button
            className="boton con-icono"
            onClick={() =>
              abrir({ titulo: nuevo(singular), url: endpoint, metodo: 'POST', campos, valores: { ...inicial }, preparar: props.preparar, validar: (v) => props.validar?.(v, 'crear') ?? {} })
            }
          >
            <Plus aria-hidden size={18} />
            {nuevo(singular)}
          </button>
        ) : null}
      </header>

      {props.encabezado ? props.encabezado({ version }) : null}

      <div className="barra">
        {props.busqueda !== false ? <label className="buscar-con-icono">
          <Search aria-hidden size={16} />
          <input
            className="buscar"
            aria-label="Buscar"
            placeholder="Buscar…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </label> : null}
        {props.filtro ? (
          <select
            value={filtro}
            onChange={(e) => {
              setFiltro(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos</option>
            {props.filtro.opciones.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        ) : null}
        {props.filtroDepartamento ? (
          <select
            aria-label="Filtrar por departamento"
            value={departamento}
            onChange={(e) => {
              setDepartamento(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todos los departamentos</option>
            {Object.entries(DEPTOS).map(([codigo, nombre]) => (
              <option key={codigo} value={codigo}>{nombre}</option>
            ))}
          </select>
        ) : null}
        {filtrosRef?.map((f) => (
          <label key={f.clave} className="filtro-ref">
            <span className="sr-only">{f.etiqueta}</span>
            <select
              value={refs[f.clave] ?? ''}
              onChange={(e) => {
                const v = e.target.value;
                setRefs((x) => ({ ...x, [f.clave]: v }));
                setPage(1);
                const url = new URL(window.location.href);
                if (v) url.searchParams.set(f.clave, v);
                else url.searchParams.delete(f.clave);
                window.history.replaceState(null, '', url);
              }}
            >
              <option value="">{f.etiqueta}: todos</option>
              {(opcionesRef[f.clave] ?? []).map((o) => (
                <option key={o._id} value={o._id}>
                  {f.mostrar ? f.mostrar(o) : o.nombre}
                </option>
              ))}
              {refs[f.clave] && !(opcionesRef[f.clave] ?? []).some((o) => o._id === refs[f.clave]) ? (
                <option value={refs[f.clave]}>{f.etiqueta} elegido</option>
              ) : null}
            </select>
            {refs[f.clave] ? (
              <button
                type="button"
                className="boton-icono"
                title="Quitar filtro"
                onClick={() => {
                  setRefs((x) => ({ ...x, [f.clave]: '' }));
                  setPage(1);
                  const url = new URL(window.location.href);
                  url.searchParams.delete(f.clave);
                  window.history.replaceState(null, '', url);
                }}
              >
                <X aria-hidden size={14} />
                <span className="sr-only">Quitar filtro de {f.etiqueta}</span>
              </button>
            ) : null}
          </label>
        ))}
        <span className="contador">{pagina ? `${pagina.total} registro(s)` : ''}</span>
        <button type="button" className="boton secundario con-icono boton-excel" onClick={exportar} disabled={exportando || !pagina?.total} title="Descargar en Excel lo que muestra la tabla">
          <FileSpreadsheet aria-hidden size={16} />
          {exportando ? 'Preparando…' : 'Excel'}
        </button>
      </div>

      {aviso ? <div className="aviso">{aviso}</div> : null}
      {error ? <div className="error">{error}</div> : null}

      <div className="tabla-envoltura">
      <div className="tabla-contenedor">
        <table className={`tabla tabla-crud ${mostrarAcciones ? 'con-acciones' : ''}`}>
          <thead>
            <tr>
              {columnas.map((c) => (
                <th key={c.clave} aria-sort={orden?.campo === c.clave ? (orden.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {props.ordenamiento === false || c.ordenable !== true ? (
                    c.titulo
                  ) : (
                    <button
                      type="button"
                      className="ordenar"
                      onClick={() => {
                        setPage(1);
                        setOrden((o) => (o?.campo === c.clave ? { campo: c.clave, dir: o.dir === 'asc' ? 'desc' : 'asc' } : { campo: c.clave, dir: 'asc' }));
                      }}
                    >
                      {c.titulo}
                      <span aria-hidden className="flecha">
                        {orden?.campo === c.clave ? (orden.dir === 'asc' ? '▲' : '▼') : '↕'}
                      </span>
                    </button>
                  )}
                </th>
              ))}
              {mostrarAcciones ? <th className="acciones-col">Acciones</th> : null}
            </tr>
          </thead>
          <tbody>
            {pagina?.data.length === 0 ? (
              <tr>
                <td colSpan={columnas.length + (mostrarAcciones ? 1 : 0)} className="vacio">
                  {q || filtro || departamento || Object.values(refs).some(Boolean)
                    ? 'No hay registros que coincidan con los filtros.'
                    : `Todavía no hay registros.${puedeCrear && campos.length ? ` Usa “${nuevo(singular)}” para empezar.` : ''}`}
                </td>
              </tr>
            ) : null}
            {!pagina && !error
              ? [0, 1, 2, 3].map((i) => (
                  <tr key={`esq-${i}`} aria-hidden>
                    {columnas.map((c) => (
                      <td key={c.clave}>
                        <span className="esqueleto" />
                      </td>
                    ))}
                    {mostrarAcciones ? <td /> : null}
                  </tr>
                ))
              : null}
            {pagina?.data.map((r) => (
              <tr key={r._id} className={inactivo(r) ? 'inactivo' : undefined}>
                {columnas.map((c) => (
                  <td key={c.clave} data-titulo={c.titulo}>
                    {c.render ? c.render(r) : c.clave === 'estado' ? <Estado valor={r.estado} /> : String(leer(r, c.clave) ?? '—')}
                  </td>
                ))}
                {mostrarAcciones ? <td className="acciones">
                  {props.acciones?.(r, ctx)}
                  {(typeof puedeEditar === 'function' ? puedeEditar(r) : puedeEditar) && campos.length > 0 && !inactivo(r) ? (
                    <button
                      className="boton-texto con-icono"
                      onClick={() =>
                        abrir({
                          titulo: `Editar ${singular}`,
                          url: `${endpoint}/${r._id}`,
                          metodo: 'PATCH',
                          campos,
                          valores: aFormulario(r, campos),
                          preparar: props.preparar,
                          validar: (v) => props.validar?.(v, 'editar') ?? {},
                        })
                      }
                    >
                      <Pencil aria-hidden size={14} />
                      Editar
                    </button>
                  ) : null}
                  {(typeof puedeDesactivar === 'function' ? puedeDesactivar(r) : puedeDesactivar) && !inactivo(r) ? (
                    <button className="boton-texto peligro con-icono" onClick={() => setPorDesactivar(r)}>
                      <Ban aria-hidden size={14} />
                      {props.textoDesactivar ?? 'Desactivar'}
                    </button>
                  ) : null}
                </td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>

      {pagina && pagina.total > pagina.limit ? (
        <div className="paginacion">
          <button className="boton secundario" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Anterior
          </button>
          <span>
            Página {page} de {totalPaginas}
          </span>
          <button className="boton secundario" disabled={page >= totalPaginas} onClick={() => setPage((p) => p + 1)}>
            Siguiente
          </button>
        </div>
      ) : null}

      {porDesactivar ? (
        <div className="modal-fondo" onClick={() => setPorDesactivar(null)}>
          <div
            className="modal modal-chico"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="titulo-confirmar"
            aria-describedby="texto-confirmar"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="titulo-confirmar">¿{verbo} este registro?</h2>
            <p id="texto-confirmar">No se borra: queda guardado en el historial y en la bitácora.</p>
            <div className="modal-botones">
              <button type="button" className="boton secundario" onClick={() => setPorDesactivar(null)} autoFocus>
                Volver
              </button>
              <button type="button" className="boton peligro" onClick={() => desactivar(porDesactivar)}>
                {verbo}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {form ? (
        <div className="modal-fondo" onClick={() => setForm(null)}>
          <form
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-formulario"
            onClick={(e) => e.stopPropagation()}
            onSubmit={guardar}
            noValidate
          >
            <h2 id="titulo-formulario">{form.titulo}</h2>
            {form.pasos ? (
              <ol className="pasos" aria-label="Pasos">
                {[...form.pasos.map((p) => p.titulo), 'Confirmar'].map((t, i) => (
                  <li key={t} className={i === paso ? 'actual' : i < paso ? 'hecho' : undefined} aria-current={i === paso ? 'step' : undefined}>
                    <span>{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>
            ) : null}
            {form.pasos && paso >= form.pasos.length ? (
              <>
                <p className="ayuda">Revisa los datos antes de guardar.</p>
                <Resumen campos={form.campos} valores={form.valores} />
              </>
            ) : null}
            <div className="formulario">
              {form.campos
                .filter((c) => !form.pasos || (paso < form.pasos.length && form.pasos[paso].campos.includes(c.clave)))
                .map((c) => (
                <CampoFormulario
                  key={c.clave}
                  campo={c}
                  valores={form.valores}
                  errores={errores}
                  cambiar={(clave, valor) => {
                    setErrores((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== clave && !k.startsWith(`${clave}.`))));
                    setForm((f) => {
                      if (!f) return f;
                      const valores = structuredClone(f.valores);
                      const partes = clave.split('.');
                      let d = valores;
                      partes.slice(0, -1).forEach((p) => {
                        d[p] = d[p] ?? {};
                        d = d[p];
                      });
                      d[partes[partes.length - 1]] = valor;
                      return { ...f, valores };
                    });
                  }}
                />
              ))}
            </div>
            {errorForm ? <div className="error">{errorForm}</div> : null}
            <div className="modal-botones">
              {form.pasos && paso > 0 ? (
                <button type="button" className="boton secundario" onClick={() => setPaso((p) => p - 1)}>
                  Atrás
                </button>
              ) : (
                <button type="button" className="boton secundario" onClick={() => setForm(null)}>
                  Cancelar
                </button>
              )}
              <button className="boton" disabled={guardando}>
                {guardando ? 'Guardando…' : form.pasos && paso < form.pasos.length ? 'Siguiente' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

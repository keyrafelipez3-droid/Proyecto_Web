'use client';

import { useEffect, useState } from 'react';
import { api, Pagina } from '@/lib/api';
import { leer, nuevo } from '@/lib/formato';
import { aFormulario, Campo, CampoFormulario, DEPTOS, limpiar, limpiarCacheRefs, Resumen } from './campos';
import { Estado } from './Estado';
import { Errores, validarCampos } from '@/lib/validacion';
import { useSesion } from '@/lib/sesion';
import { iconoDeRuta } from '@/lib/menu';
import { Ban, Download, Pencil, Plus, Search } from 'lucide-react';

export type Registro = Record<string, any>;

export interface Columna {
  clave: string;
  titulo: string;
  ordenable?: boolean;
  render?: (r: Registro) => React.ReactNode;
  csv?: (r: Registro) => string | number | null | undefined;
}

function celdaCsv(valor: unknown): string {
  let texto = String(valor ?? '');
  if (typeof valor === 'string' && (/^[\t\r\n]/.test(texto) || /^\s*[=+\-@＝＋－＠]/.test(texto))) {
    texto = `'${texto}`;
  }
  return `"${texto.replace(/"/g, '""')}"`;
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
  filtroDepartamento?: boolean;
  archivoCsv?: string;
  acciones?: (r: Registro, ctx: AccionesCtx) => React.ReactNode;
  encabezado?: (ctx: { version: number }) => React.ReactNode;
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
  const [descargando, setDescargando] = useState(false);
  const [errorCsv, setErrorCsv] = useState('');

  const filtros = new URLSearchParams();
  if (orden) {
    filtros.set('orden', orden.campo);
    filtros.set('dir', orden.dir);
  }
  if (q) filtros.set('q', q);
  if (filtro && props.filtro) filtros.set(props.filtro.clave, filtro);
  if (departamento && props.filtroDepartamento) filtros.set('departamento', departamento);
  const consulta = filtros.toString();

  useEffect(() => {
    let vigente = true;
    const t = setTimeout(async () => {
      setError('');
      const params = new URLSearchParams(consulta);
      params.set('page', String(page));
      params.set('limit', '15');
      try {
        const datos = await api<Pagina<Registro>>(`${endpoint}?${params}`);
        if (vigente) setPagina(datos);
      } catch (e) {
        if (vigente) setError((e as Error).message);
      }
    }, 250);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [consulta, endpoint, page, version]);

  const recargar = () => setVersion((v) => v + 1);
  const avisar = (texto: string) => {
    setAviso(texto);
    setTimeout(() => setAviso(''), 4000);
  };

  const descargarCsv = async () => {
    setDescargando(true);
    setErrorCsv('');
    const params = new URLSearchParams(consulta);
    params.set('limit', '100');
    const lineas = [columnas.map((c) => celdaCsv(c.titulo)).join(';')];
    try {
      let ultimaPagina = 1;
      for (let numero = 1; numero <= ultimaPagina; numero += 1) {
        params.set('page', String(numero));
        const datos = await api<Pagina<Registro>>(`${endpoint}?${params}`);
        if (numero === 1) ultimaPagina = Math.ceil(datos.total / datos.limit);
        for (const fila of datos.data) {
          lineas.push(columnas.map((c) => celdaCsv(c.csv ? c.csv(fila) : leer(fila, c.clave))).join(';'));
        }
      }

      const url = URL.createObjectURL(new Blob(['\uFEFF', lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `${props.archivoCsv}.csv`;
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setErrorCsv(`No se pudo descargar el CSV. ${(e as Error).message}`);
    } finally {
      setDescargando(false);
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

      <div className="barra" style={props.archivoCsv ? { flexWrap: 'wrap' } : undefined}>
        <label className="buscar-con-icono">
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
        </label>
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
        {props.archivoCsv ? (
          <button type="button" className="boton secundario con-icono" onClick={descargarCsv} disabled={descargando}>
            <Download aria-hidden size={16} />
            {descargando ? 'Preparando descarga…' : 'Descargar Excel (CSV)'}
          </button>
        ) : null}
        <span className="contador">{pagina ? `${pagina.total} registro(s)` : ''}</span>
      </div>

      {aviso ? <div className="aviso">{aviso}</div> : null}
      {error ? <div className="error">{error}</div> : null}
      {errorCsv ? <div className="error" role="alert">{errorCsv}</div> : null}

      <div className="tabla-contenedor">
        <table className="tabla tabla-crud">
          <thead>
            <tr>
              {columnas.map((c) => (
                <th key={c.clave} aria-sort={orden?.campo === c.clave ? (orden.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                  {c.ordenable === false ? (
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
              <th className="acciones-col">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {pagina?.data.length === 0 ? (
              <tr>
                <td colSpan={columnas.length + 1} className="vacio">
                  {q || filtro || departamento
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
                    <td />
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
                <td className="acciones">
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
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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

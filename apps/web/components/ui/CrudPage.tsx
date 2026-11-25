'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, Pagina } from '@/lib/api';
import { leer, nuevo } from '@/lib/formato';
import { aFormulario, Campo, CampoFormulario, limpiar, limpiarCacheRefs } from './campos';
import { Estado } from './Estado';
import { Errores, validarCampos } from '@/lib/validacion';
import { useSesion } from '@/lib/sesion';

export type Registro = Record<string, any>;

export interface Columna {
  clave: string;
  titulo: string;
  render?: (r: Registro) => React.ReactNode;
}

interface Formulario {
  titulo: string;
  url: string;
  metodo: 'POST' | 'PATCH';
  campos: Campo[];
  valores: Registro;
  /** Ajusta los valores antes de enviarlos. */
  preparar?: (v: Registro) => Registro;
  /** Reglas extra que dependen de varios campos (por ejemplo, rango de fechas). */
  validar?: (v: Registro) => Errores;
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
  /** Nombre en singular para los botones: "donante" */
  singular: string;
  columnas: Columna[];
  campos?: Campo[];
  /** Valores por defecto al crear. */
  inicial?: Registro;
  preparar?: (v: Registro) => Registro;
  /** Reglas extra; modo indica si se está creando o editando. */
  validar?: (v: Registro, modo: 'crear' | 'editar') => Errores;
  puedeCrear?: boolean;
  puedeEditar?: boolean | ((r: Registro) => boolean);
  /** Roles que pueden crear, editar y desactivar (el administrador siempre). Por defecto, todos los que ven la pantalla. */
  rolesEscritura?: string[];
  /** Texto del botón de desactivar (por ejemplo, "Cancelar"). */
  textoDesactivar?: string;
  puedeDesactivar?: boolean | ((r: Registro) => boolean);
  /** Filtro por estado o tipo que aparece arriba de la tabla. */
  filtro?: { clave: string; opciones: string[] };
  acciones?: (r: Registro, ctx: AccionesCtx) => React.ReactNode;
  encabezado?: (ctx: { version: number }) => React.ReactNode;
}

/**
 * Pantalla estándar de un módulo: lista con búsqueda y páginas, formulario de alta/edición y desactivar.
 * Llama a GET/POST/PATCH de la API con la forma de la guía (sección 5).
 */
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
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [form, setForm] = useState<Formulario | null>(null);
  const [errorForm, setErrorForm] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [guardando, setGuardando] = useState(false);
  const [version, setVersion] = useState(0);

  const cargar = useCallback(async () => {
    setError('');
    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (q) params.set('q', q);
    if (filtro && props.filtro) params.set(props.filtro.clave, filtro);
    try {
      setPagina(await api<Pagina<Registro>>(`${endpoint}?${params}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [endpoint, page, q, filtro, props.filtro]);

  useEffect(() => {
    const t = setTimeout(cargar, 250);
    return () => clearTimeout(t);
  }, [cargar, version]);

  const recargar = () => setVersion((v) => v + 1);
  const avisar = (texto: string) => {
    setAviso(texto);
    setTimeout(() => setAviso(''), 4000);
  };

  const abrir: AccionesCtx['abrir'] = (f) => {
    setErrorForm('');
    setErrores({});
    setForm({ ...f, valores: f.valores ?? {} });
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setErrorForm('');
    const errs = { ...validarCampos(form.campos, form.valores), ...(form.validar?.(form.valores) ?? {}) };
    setErrores(errs);
    if (Object.keys(errs).length > 0) {
      setErrorForm(`Revisa ${Object.keys(errs).length === 1 ? 'el campo marcado' : 'los campos marcados'} en rojo.`);
      requestAnimationFrame(() => {
        const primero = document.querySelector<HTMLElement>('.modal .con-error input, .modal .con-error select, .modal .con-error textarea');
        primero?.focus();
      });
      return;
    }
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

  // Escape cierra el formulario (accesibilidad de teclado).
  useEffect(() => {
    if (!form) return;
    const alPulsar = (e: KeyboardEvent) => e.key === 'Escape' && setForm(null);
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [form]);

  const desactivar = async (r: Registro) => {
    if (!confirm(`¿${props.textoDesactivar ?? 'Desactivar'} este registro? No se borra: queda en el historial.`)) return;
    try {
      await api(`${endpoint}/${r._id}/desactivar`, { method: 'PATCH' });
      avisar('Registro desactivado');
      recargar();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const ctx: AccionesCtx = { abrir, recargar, avisar };
  const totalPaginas = pagina ? Math.max(1, Math.ceil(pagina.total / pagina.limit)) : 1;
  const inactivo = (r: Registro) =>
    r.activo === false || ['inactivo', 'inactiva', 'cerrada', 'reemplazado', 'cancelada', 'rechazada'].includes(r.estado);

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>{titulo}</h1>
          {descripcion ? <p className="descripcion">{descripcion}</p> : null}
        </div>
        {puedeCrear && campos.length > 0 ? (
          <button
            className="boton"
            onClick={() =>
              abrir({ titulo: nuevo(singular), url: endpoint, metodo: 'POST', campos, valores: { ...inicial }, preparar: props.preparar, validar: (v) => props.validar?.(v, 'crear') ?? {} })
            }
          >
            + {nuevo(singular)}
          </button>
        ) : null}
      </header>

      {props.encabezado ? props.encabezado({ version }) : null}

      <div className="barra">
        <input
          className="buscar"
          placeholder="Buscar…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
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
        <span className="contador">{pagina ? `${pagina.total} registro(s)` : ''}</span>
      </div>

      {aviso ? <div className="aviso">{aviso}</div> : null}
      {error ? <div className="error">{error}</div> : null}

      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              {columnas.map((c) => (
                <th key={c.clave}>{c.titulo}</th>
              ))}
              <th className="acciones-col">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {pagina?.data.length === 0 ? (
              <tr>
                <td colSpan={columnas.length + 1} className="vacio">
                  Todavía no hay registros. {puedeCrear && campos.length ? `Usa “${nuevo(singular)}” para empezar.` : ''}
                </td>
              </tr>
            ) : null}
            {!pagina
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
                  <td key={c.clave}>
                    {c.render ? c.render(r) : c.clave === 'estado' ? <Estado valor={r.estado} /> : String(leer(r, c.clave) ?? '—')}
                  </td>
                ))}
                <td className="acciones">
                  {props.acciones?.(r, ctx)}
                  {(typeof puedeEditar === 'function' ? puedeEditar(r) : puedeEditar) && campos.length > 0 && !inactivo(r) ? (
                    <button
                      className="boton-texto"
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
                      Editar
                    </button>
                  ) : null}
                  {(typeof puedeDesactivar === 'function' ? puedeDesactivar(r) : puedeDesactivar) && !inactivo(r) ? (
                    <button className="boton-texto peligro" onClick={() => desactivar(r)}>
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
            <div className="formulario">
              {form.campos.map((c) => (
                <CampoFormulario
                  key={c.clave}
                  campo={c}
                  valores={form.valores}
                  errores={errores}
                  cambiar={(clave, valor) => {
                    // Al corregir un campo se borra su error (y los de sus filas, si es una lista).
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
              <button type="button" className="boton secundario" onClick={() => setForm(null)}>
                Cancelar
              </button>
              <button className="boton" disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  CheckCheck,
  CircleAlert,
  CircleCheck,
  Info,
  MessageSquarePlus,
  Pin,
  PinOff,
  TriangleAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useSesion } from '@/lib/sesion';
import { guardarPreferencias, usePreferencias } from '@/lib/preferencias';
import { fechaHora } from '@/lib/formato';
import { sonar, desbloquearSonido } from './sonido';

export interface Aviso {
  clave: string;
  nivel: 'peligro' | 'atencion' | 'info' | 'ok';
  texto: string;
  detalle?: string;
  enlace: string;
  fecha?: string | null;
  sinLeer?: boolean;
}
export interface GrupoAvisos {
  tema: string;
  titulo: string;
  items: Aviso[];
}

interface Ctx {
  fijo: boolean;
  grupos: GrupoAvisos[];
  nuevos: number;
  abierto: boolean;
  abrir: () => void;
  cerrar: () => void;
  alternar: () => void;
}

function useMedia(consulta: string) {
  const [coincide, setCoincide] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const cambiar = () => setCoincide(m.matches);
    cambiar();
    m.addEventListener('change', cambiar);
    return () => m.removeEventListener('change', cambiar);
  }, [consulta]);
  return coincide;
}

const AvisosContext = createContext<Ctx | null>(null);
export const useAvisos = () => useContext(AvisosContext);

const ICONO = { peligro: CircleAlert, atencion: TriangleAlert, info: Info, ok: CircleCheck };
const CADA_VISIBLE = 45_000;
const CADA_OCULTA = 120_000;
const MAX_VISTOS = 500;
const BANCO = ['administrador', 'coordinador'];

function leerVistos(clave: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(clave) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

interface Toast {
  id: number;
  aviso: Aviso;
  titulo: string;
}

export function AvisosProvider({ children }: { children: React.ReactNode }) {
  const { usuario } = useSesion();
  const prefs = usePreferencias();
  const ruta = usePathname();
  const router = useRouter();
  const [grupos, setGrupos] = useState<GrupoAvisos[]>([]);
  const [vistos, setVistos] = useState<Set<string>>(new Set());
  const [abierto, setAbierto] = useState(false);
  const [tema, setTema] = useState('todos');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [error, setError] = useState(false);
  const avisados = useRef<Set<string>>(new Set());
  const primera = useRef(true);
  const abiertoRef = useRef(false);
  abiertoRef.current = abierto;
  const sonidoRef = useRef(prefs.sonido);
  sonidoRef.current = prefs.sonido;
  const anchoGrande = useMedia('(min-width: 1280px)');
  const fijo = prefs.panelFijo && anchoGrande;
  const claveVistos = usuario ? `bab_avisos_vistos_${usuario._id}` : '';

  useEffect(() => {
    if (!claveVistos) return;
    setVistos(leerVistos(claveVistos));
    avisados.current = new Set();
    primera.current = true;
  }, [claveVistos]);

  useEffect(desbloquearSonido, []);

  const mostrarToasts = useCallback(
    (lista: { aviso: Aviso; titulo: string }[]) => {
      if (lista.length === 0) return;
      const ahora = Date.now();
      const nuevos: Toast[] =
        lista.length > 3
          ? [
              ...lista.slice(0, 2).map((x, i) => ({ id: ahora + i, ...x })),
              {
                id: ahora + 9,
                titulo: 'Avisos',
                aviso: { clave: 'resumen', nivel: 'info', texto: `Y ${lista.length - 2} aviso(s) más`, enlace: '#avisos' },
              },
            ]
          : lista.map((x, i) => ({ id: ahora + i, ...x }));
      setToasts((t) => [...t, ...nuevos].slice(-4));
      if (abiertoRef.current) setTimeout(() => setToasts([]), 1500);
      nuevos.forEach((n) => setTimeout(() => setToasts((t) => t.filter((x) => x.id !== n.id)), 8000));
      const urgente = lista.some((x) => x.aviso.nivel === 'peligro');
      if (sonidoRef.current) sonar(urgente ? 'urgente' : 'normal');
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
        const n = new Notification(lista.length === 1 ? lista[0].titulo : `${lista.length} avisos nuevos`, {
          body: lista[0].aviso.texto,
          icon: '/marca/jucumari-icono.svg',
          tag: 'bab-avisos',
        });
        n.onclick = () => {
          window.focus();
          n.close();
        };
      }
    },
    [],
  );

  const cargar = useCallback(async () => {
    if (!usuario || usuario.terminosPendientes) return;
    try {
      const r = await api<{ grupos: GrupoAvisos[] }>('/avisos/panel');
      setError(false);
      setGrupos(r.grupos);
      const vistosAhora = leerVistos(claveVistos);
      const porAvisar = r.grupos.flatMap((g) =>
        g.items.filter((a) => !vistosAhora.has(a.clave) && !avisados.current.has(a.clave)).map((aviso) => ({ aviso, titulo: g.titulo })),
      );
      porAvisar.forEach((x) => avisados.current.add(x.aviso.clave));
      if (primera.current) {
        primera.current = false;
        if (porAvisar.length > 0) {
          mostrarToasts(
            porAvisar.length > 1
              ? [{ titulo: 'Bienvenida', aviso: { clave: 'inicio', nivel: porAvisar.some((x) => x.aviso.nivel === 'peligro') ? 'peligro' : 'info', texto: `Tienes ${porAvisar.length} aviso(s) sin ver`, enlace: '#avisos' } }]
              : porAvisar,
          );
        }
      } else {
        mostrarToasts(porAvisar);
      }
    } catch {
      setError(true);
    }
  }, [usuario, claveVistos, mostrarToasts]);

  // Consulta periódica (más espaciada si la pestaña no está a la vista) y al volver a la pestaña
  useEffect(() => {
    if (!usuario) return;
    let t: ReturnType<typeof setTimeout>;
    const ciclo = async () => {
      await cargar();
      t = setTimeout(ciclo, document.hidden ? CADA_OCULTA : CADA_VISIBLE);
    };
    void ciclo();
    const alVolver = () => {
      if (!document.hidden) {
        clearTimeout(t);
        void ciclo();
      }
    };
    document.addEventListener('visibilitychange', alVolver);
    window.addEventListener('bab:avisos', alVolver);
    window.addEventListener('bab-avisos', alVolver);
    return () => {
      clearTimeout(t);
      document.removeEventListener('visibilitychange', alVolver);
      window.removeEventListener('bab:avisos', alVolver);
      window.removeEventListener('bab-avisos', alVolver);
    };
  }, [usuario, cargar]);

  const marcarVistos = useCallback(
    (claves: string[]) => {
      if (!claveVistos || claves.length === 0) return;
      setVistos((v) => {
        const n = new Set(v);
        claves.forEach((c) => n.add(c));
        const lista = [...n].slice(-MAX_VISTOS);
        localStorage.setItem(claveVistos, JSON.stringify(lista));
        return new Set(lista);
      });
    },
    [claveVistos],
  );

  const todas = useMemo(() => grupos.flatMap((g) => g.items), [grupos]);
  const nuevos = todas.filter((a) => !vistos.has(a.clave)).length;

  // Lo que estaba sin ver al abrir el panel sigue marcado como nuevo mientras está abierto
  const [nuevosAlAbrir, setNuevosAlAbrir] = useState<Set<string>>(new Set());
  const abrir = useCallback(() => {
    setNuevosAlAbrir(new Set(todas.filter((a) => !vistos.has(a.clave)).map((a) => a.clave)));
    setAbierto(true);
  }, [todas, vistos]);
  useEffect(() => {
    if (!abierto) return;
    marcarVistos(todas.map((a) => a.clave));
    setToasts([]);
    // Los avisos guardados (Notificaciones) quedan leídos al abrir el panel; el historial sigue en /avisos
    if (grupos.some((g) => g.tema === 'notificaciones' && g.items.some((a) => a.sinLeer))) {
      api('/avisos/leer-todos', { method: 'PATCH' }).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, todas, marcarVistos]);
  const cerrar = useCallback(() => setAbierto(false), []);
  const alternar = useCallback(() => (abierto ? cerrar() : abrir()), [abierto, abrir, cerrar]);

  useEffect(() => {
    if (!abierto || fijo) return;
    const alPulsar = (e: KeyboardEvent) => e.key === 'Escape' && cerrar();
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [abierto, fijo, cerrar]);

  // Al navegar desde el panel flotante, se cierra (el fijo se queda)
  useEffect(() => {
    if (!fijo) setAbierto(false);
  }, [ruta, fijo]);

  // El panel fijo se abre solo al entrar
  useEffect(() => {
    if (fijo && usuario) setAbierto(true);
  }, [fijo, usuario]);

  const ctx: Ctx = { fijo: fijo && abierto, grupos, nuevos, abierto, abrir, cerrar, alternar };
  const visibles = tema === 'todos' ? grupos : grupos.filter((g) => g.tema === tema);
  const esBanco = usuario ? BANCO.includes(usuario.rol) : false;

  return (
    <AvisosContext.Provider value={ctx}>
      {children}
      {usuario ? (
        <>
          {abierto && !fijo ? <div className="avisos-fondo" onClick={cerrar} aria-hidden /> : null}
          <aside
            id="avisos"
            className={`panel-avisos ${abierto ? 'abierto' : ''} ${fijo ? 'fijo' : ''}`}
            aria-label="Avisos y notificaciones"
            aria-hidden={!abierto}
            inert={!abierto}
          >
            <header className="avisos-cabecera">
              <h2>
                <BellRing aria-hidden size={20} /> Avisos
              </h2>
              <div className="avisos-herramientas">
                <button
                  type="button"
                  className="boton-icono"
                  onClick={() => {
                    guardarPreferencias({ sonido: !prefs.sonido });
                    if (!prefs.sonido) sonar('normal');
                  }}
                  aria-pressed={prefs.sonido}
                  title={prefs.sonido ? 'Silenciar los avisos' : 'Activar el sonido'}
                >
                  {prefs.sonido ? <Volume2 aria-hidden size={18} /> : <VolumeX aria-hidden size={18} />}
                  <span className="sr-only">{prefs.sonido ? 'Sonido activado' : 'Sonido apagado'}</span>
                </button>
                <button
                  type="button"
                  className="boton-icono solo-escritorio"
                  onClick={() => guardarPreferencias({ panelFijo: !prefs.panelFijo })}
                  aria-pressed={prefs.panelFijo}
                  title={prefs.panelFijo ? 'Dejar de fijar el panel' : 'Fijar el panel a la derecha'}
                >
                  {prefs.panelFijo ? <PinOff aria-hidden size={18} /> : <Pin aria-hidden size={18} />}
                  <span className="sr-only">Fijar panel</span>
                </button>
                <button type="button" className="boton-icono" onClick={() => {
                  if (prefs.panelFijo) guardarPreferencias({ panelFijo: false });
                  cerrar();
                }} title="Cerrar">
                  <X aria-hidden size={18} />
                  <span className="sr-only">Cerrar avisos</span>
                </button>
              </div>
            </header>

            {grupos.length > 1 ? (
              <div className="avisos-temas" role="tablist" aria-label="Temas">
                <button type="button" role="tab" aria-selected={tema === 'todos'} className={tema === 'todos' ? 'activo' : ''} onClick={() => setTema('todos')}>
                  Todos <span className="avisos-cuenta">{todas.length}</span>
                </button>
                {grupos.map((g) => (
                  <button key={g.tema} type="button" role="tab" aria-selected={tema === g.tema} className={`tema-${g.tema} ${tema === g.tema ? 'activo' : ''}`} onClick={() => setTema(g.tema)}>
                    {g.titulo} <span className="avisos-cuenta">{g.items.length}</span>
                  </button>
                ))}
              </div>
            ) : null}

            <div className="avisos-lista">
              {error && grupos.length === 0 ? <p className="ayuda">No se pudieron cargar los avisos. Se vuelve a intentar en un momento.</p> : null}
              {!error && grupos.length === 0 ? (
                <div className="avisos-vacio">
                  <CheckCheck aria-hidden size={28} />
                  <p>Todo al día. Cuando llegue algo nuevo o importante, sonará y aparecerá aquí.</p>
                </div>
              ) : null}
              {visibles.map((g) => (
                <section key={g.tema} className={`avisos-grupo tema-${g.tema}`}>
                  <h3>{g.titulo}</h3>
                  <ul>
                    {g.items.map((a) => {
                      const Icono = ICONO[a.nivel];
                      return (
                        <li key={a.clave}>
                          <Link href={a.enlace} className={`aviso-item nivel-${a.nivel} ${nuevosAlAbrir.has(a.clave) ? 'nuevo' : ''}`}>
                            <Icono aria-hidden size={18} className="aviso-icono" />
                            <span className="aviso-texto">
                              <strong>{a.texto}</strong>
                              {a.detalle ? <small>{a.detalle}</small> : null}
                              {a.fecha ? <time dateTime={a.fecha}>{fechaHora(a.fecha)}</time> : null}
                            </span>
                            {nuevosAlAbrir.has(a.clave) ? <span className="aviso-punto" aria-label="Nuevo" /> : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>

            <footer className="avisos-pie">
              <div className="avisos-pie-botones">
                <Link href={esBanco ? '/mensajes' : '/mensajes?nuevo=1'} className="boton secundario con-icono">
                  <MessageSquarePlus aria-hidden size={16} />
                  {esBanco ? 'Ver mensajes' : 'Escribir al Banco'}
                </Link>
                <Link href="/avisos" className="boton secundario">
                  Historial
                </Link>
              </div>
              {typeof Notification !== 'undefined' && Notification.permission === 'default' ? (
                <button type="button" className="boton-texto" onClick={() => void Notification.requestPermission()}>
                  Avisarme también con la pestaña cerrada
                </button>
              ) : null}
            </footer>
          </aside>

          <div className="avisos-toasts" aria-live="polite" aria-atomic="false">
            {toasts.map((t) => {
              const Icono = ICONO[t.aviso.nivel];
              return (
                <div key={t.id} className={`aviso-toast nivel-${t.aviso.nivel}`} role="status">
                  <button
                    type="button"
                    className="aviso-toast-cuerpo"
                    onClick={() => {
                      setToasts((x) => x.filter((y) => y.id !== t.id));
                      if (t.aviso.enlace === '#avisos') abrir();
                      else router.push(t.aviso.enlace);
                    }}
                  >
                    <Icono aria-hidden size={20} />
                    <span>
                      <small>{t.titulo}</small>
                      <strong>{t.aviso.texto}</strong>
                    </span>
                  </button>
                  <button type="button" className="boton-icono" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}>
                    <X aria-hidden size={16} />
                    <span className="sr-only">Cerrar</span>
                  </button>
                </div>
              );
            })}
          </div>
        </>
      ) : null}
    </AvisosContext.Provider>
  );
}

/** Campana con el número de avisos sin ver. Abre el panel de la derecha. */
export function BotonAvisos({ className = '' }: { className?: string }) {
  const ctx = useAvisos();
  if (!ctx) return null;
  return (
    <button
      type="button"
      className={`boton-avisos ${ctx.nuevos > 0 ? 'con-nuevos' : ''} ${className}`}
      onClick={ctx.alternar}
      aria-expanded={ctx.abierto}
      aria-controls="avisos"
      title="Avisos"
    >
      {ctx.nuevos > 0 ? <BellRing aria-hidden size={20} /> : <Bell aria-hidden size={20} />}
      <span className="sr-only">Avisos{ctx.nuevos > 0 ? `: ${ctx.nuevos} sin ver` : ''}</span>
      {ctx.nuevos > 0 ? <span className="boton-avisos-numero" aria-hidden>{ctx.nuevos > 99 ? '99+' : ctx.nuevos}</span> : null}
    </button>
  );
}

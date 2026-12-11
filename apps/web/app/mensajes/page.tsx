'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, MessageSquarePlus, MessagesSquare, Send } from 'lucide-react';
import { api, Pagina } from '@/lib/api';
import { useSesion } from '@/lib/sesion';
import { etiqueta, fechaHora } from '@/lib/formato';
import { Avatar } from '@/components/Avatar';

const TEMAS = [
  { valor: 'reclamo', texto: 'Reclamo' },
  { valor: 'urgente', texto: 'Solicitud urgente' },
  { valor: 'duda', texto: 'Tengo una duda' },
  { valor: 'sugerencia', texto: 'Sugerencia' },
  { valor: 'otro', texto: 'Otro' },
];
const textoTema = (t: string) => TEMAS.find((x) => x.valor === t)?.texto ?? t;
const BANCO = ['administrador', 'coordinador'];

interface Mensaje {
  _id: string;
  nombre: string;
  deBanco: boolean;
  texto: string;
  fecha: string;
}
interface Conversacion {
  _id: string;
  tema: string;
  asunto: string;
  personaNombre: string;
  personaRol: string;
  entidad?: string;
  estado: 'abierta' | 'cerrada';
  mensajes: Mensaje[];
  ultimoMensaje: string;
  sinLeer?: boolean;
}

const avisarPanel = () => window.dispatchEvent(new Event('bab:avisos'));

export default function MensajesPage() {
  return (
    <Suspense fallback={<div className="pagina">Cargando…</div>}>
      <Contenido />
    </Suspense>
  );
}

function Contenido() {
  const { usuario } = useSesion();
  const banco = BANCO.includes(usuario?.rol ?? '');
  const params = useSearchParams();
  const router = useRouter();
  const elegida = params.get('c');
  const [lista, setLista] = useState<Pagina<Conversacion> | null>(null);
  const [tema, setTema] = useState('');
  const [estado, setEstado] = useState('abierta');
  const [actual, setActual] = useState<Conversacion | null>(null);
  const [nueva, setNueva] = useState(params.get('nuevo') === '1');
  const [error, setError] = useState('');

  const cargarLista = useCallback(async () => {
    const q = new URLSearchParams({ limit: '50' });
    if (tema) q.set('tema', tema);
    if (estado) q.set('estado', estado);
    try {
      setLista(await api<Pagina<Conversacion>>(`/conversaciones?${q}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [tema, estado]);

  const cargarActual = useCallback(async () => {
    if (!elegida) return setActual(null);
    try {
      setActual(await api<Conversacion>(`/conversaciones/${elegida}`));
      avisarPanel();
    } catch (e) {
      setError((e as Error).message);
    }
  }, [elegida]);

  useEffect(() => {
    void cargarLista();
    const t = setInterval(cargarLista, 20_000);
    return () => clearInterval(t);
  }, [cargarLista]);

  useEffect(() => {
    void cargarActual();
    const t = setInterval(() => !document.hidden && cargarActual(), 15_000);
    return () => clearInterval(t);
  }, [cargarActual]);

  const abrir = (id: string | null) => {
    setNueva(false);
    router.replace(id ? `/mensajes?c=${id}` : '/mensajes', { scroll: false });
  };

  return (
    <div className="pagina pagina-mensajes">
      <header className="pagina-cabecera">
        <div className="titulo-con-icono">
          <span className="icono-pagina" aria-hidden>
            <MessagesSquare size={24} />
          </span>
          <div>
            <h1>Mensajes</h1>
            <p className="descripcion">
              {banco
                ? 'Reclamos, pedidos urgentes, dudas y sugerencias de organizaciones, donantes y voluntarios.'
                : 'Escribe al Banco de Alimentos: un reclamo, algo urgente o una duda. Te avisamos con sonido cuando respondan.'}
            </p>
          </div>
        </div>
        <button className="boton con-icono" onClick={() => { setNueva(true); router.replace('/mensajes', { scroll: false }); }}>
          <MessageSquarePlus aria-hidden size={18} />
          {banco ? 'Escribir a alguien' : 'Escribir al Banco'}
        </button>
      </header>

      {error ? <div className="error" role="alert">{error}</div> : null}

      <div className={`mensajes ${elegida || nueva ? 'con-detalle' : ''}`}>
        <section className="mensajes-lista panel" aria-label="Conversaciones">
          <div className="mensajes-filtros">
            <select value={tema} onChange={(e) => setTema(e.target.value)} aria-label="Tema">
              <option value="">Todos los temas</option>
              {TEMAS.map((t) => (
                <option key={t.valor} value={t.valor}>
                  {t.texto}
                </option>
              ))}
            </select>
            <select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Estado">
              <option value="abierta">Abiertas</option>
              <option value="cerrada">Resueltas</option>
              <option value="">Todas</option>
            </select>
          </div>
          {lista?.data.length === 0 ? <p className="ayuda mensajes-vacio">No hay conversaciones {estado === 'abierta' ? 'abiertas' : ''}.</p> : null}
          <ul>
            {lista?.data.map((c) => {
              const ultimo = c.mensajes[c.mensajes.length - 1];
              return (
                <li key={c._id}>
                  <button type="button" className={`conversacion-item ${c._id === elegida ? 'activa' : ''} ${c.sinLeer ? 'sin-leer' : ''}`} onClick={() => abrir(c._id)}>
                    <span className={`chip-tema tema-${c.tema}`}>{textoTema(c.tema)}</span>
                    <strong>{c.asunto}</strong>
                    {banco ? <span className="ayuda">{c.entidad ?? c.personaNombre} · {etiqueta(c.personaRol)}</span> : null}
                    {ultimo ? <span className="conversacion-ultimo">{ultimo.deBanco ? 'Banco' : ultimo.nombre}: {ultimo.texto}</span> : null}
                    <time dateTime={c.ultimoMensaje}>{fechaHora(c.ultimoMensaje)}</time>
                    {c.sinLeer ? <span className="aviso-punto" aria-label="Sin leer" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="mensajes-detalle panel" aria-label="Conversación">
          {nueva ? (
            <NuevaConversacion
              banco={banco}
              cancelar={() => setNueva(false)}
              creada={(c) => {
                void cargarLista();
                abrir(c._id);
                avisarPanel();
              }}
            />
          ) : actual ? (
            <Hilo
              c={actual}
              banco={banco}
              volver={() => abrir(null)}
              cambio={(c) => {
                setActual(c);
                void cargarLista();
                avisarPanel();
              }}
            />
          ) : (
            <div className="mensajes-elegir">
              <MessagesSquare aria-hidden size={36} />
              <p>Elige una conversación o escribe una nueva.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Hilo({ c, banco, volver, cambio }: { c: Conversacion; banco: boolean; volver: () => void; cambio: (c: Conversacion) => void }) {
  const { usuario } = useSesion();
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const fin = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fin.current?.scrollIntoView({ block: 'end' });
  }, [c.mensajes.length]);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!texto.trim()) return;
    setEnviando(true);
    setError('');
    try {
      cambio(await api<Conversacion>(`/conversaciones/${c._id}/mensajes`, { method: 'POST', body: { texto } }));
      setTexto('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <header className="hilo-cabecera">
        <button type="button" className="boton-icono solo-movil" onClick={volver} title="Volver">
          <ArrowLeft aria-hidden size={18} />
          <span className="sr-only">Volver a la lista</span>
        </button>
        <div>
          <span className={`chip-tema tema-${c.tema}`}>{textoTema(c.tema)}</span>
          <h2>{c.asunto}</h2>
          <p className="ayuda">
            {banco ? `${c.entidad ? `${c.entidad} · ` : ''}${c.personaNombre} (${etiqueta(c.personaRol)})` : 'Conversación con el Banco de Alimentos'}
            {c.estado === 'cerrada' ? ' · Resuelta' : ''}
          </p>
        </div>
        {c.estado === 'abierta' ? (
          <button
            type="button"
            className="boton-texto con-icono"
            onClick={async () => cambio(await api<Conversacion>(`/conversaciones/${c._id}/cerrar`, { method: 'PATCH' }))}
          >
            <CheckCircle2 aria-hidden size={16} /> Marcar resuelta
          </button>
        ) : null}
      </header>
      <div className="hilo-mensajes">
        {c.mensajes.map((m) => {
          const mio = banco ? m.deBanco : !m.deBanco;
          return (
            <div key={m._id} className={`burbuja ${mio ? 'mia' : ''} ${m.deBanco ? 'del-banco' : ''}`}>
              <div className="burbuja-autor">
                {mio ? null : <Avatar nombre={m.nombre} tamano={24} />}
                <strong>{mio && m.nombre === usuario?.nombre ? 'Tú' : m.nombre}</strong>
                {m.deBanco && !banco ? <span className="chip-banco">Banco</span> : null}
              </div>
              <p>{m.texto}</p>
              <time dateTime={m.fecha}>{fechaHora(m.fecha)}</time>
            </div>
          );
        })}
        <div ref={fin} />
      </div>
      {c.estado === 'abierta' ? (
        <form className="hilo-responder" onSubmit={enviar}>
          <label className="sr-only" htmlFor="respuesta">
            Tu mensaje
          </label>
          <textarea
            id="respuesta"
            rows={2}
            maxLength={2000}
            placeholder="Escribe tu mensaje…"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void enviar(e);
              }
            }}
          />
          <button className="boton con-icono" disabled={enviando || !texto.trim()}>
            <Send aria-hidden size={16} />
            {enviando ? 'Enviando…' : 'Enviar'}
          </button>
          {error ? <div className="error" role="alert">{error}</div> : null}
        </form>
      ) : (
        <p className="ayuda hilo-cerrada">Esta conversación está resuelta. Si necesitas algo más, escribe una nueva.</p>
      )}
    </>
  );
}

function NuevaConversacion({ banco, cancelar, creada }: { banco: boolean; cancelar: () => void; creada: (c: Conversacion) => void }) {
  const [tema, setTema] = useState('duda');
  const [asunto, setAsunto] = useState('');
  const [texto, setTexto] = useState('');
  const [personaId, setPersonaId] = useState('');
  const [contactos, setContactos] = useState<{ _id: string; nombre: string; rol: string }[]>([]);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (banco) api<typeof contactos>('/conversaciones/contactos').then(setContactos).catch(() => undefined);
  }, [banco]);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      creada(await api<Conversacion>('/conversaciones', { method: 'POST', body: { tema, asunto, texto, ...(banco ? { personaId } : {}) } }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="nueva-conversacion" onSubmit={enviar}>
      <h2>{banco ? 'Escribir a una organización, donante o voluntario' : 'Escribir al Banco'}</h2>
      {banco ? (
        <label>
          Para
          <select value={personaId} onChange={(e) => setPersonaId(e.target.value)} required>
            <option value="">Elige a quién</option>
            {contactos.map((p) => (
              <option key={p._id} value={p._id}>
                {p.nombre} ({etiqueta(p.rol)})
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <fieldset className="temas-radio">
        <legend>Tema</legend>
        {TEMAS.map((t) => (
          <label key={t.valor} className={`chip-tema tema-${t.valor} ${tema === t.valor ? 'elegido' : ''}`}>
            <input type="radio" name="tema" value={t.valor} checked={tema === t.valor} onChange={() => setTema(t.valor)} />
            {t.texto}
          </label>
        ))}
      </fieldset>
      <label>
        Asunto
        <input value={asunto} onChange={(e) => setAsunto(e.target.value)} maxLength={120} minLength={3} required placeholder="Ej.: Llegó arroz con el empaque roto" />
      </label>
      <label>
        Mensaje
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={5} maxLength={2000} required />
      </label>
      {error ? <div className="error" role="alert">{error}</div> : null}
      <div className="modal-botones">
        <button type="button" className="boton secundario" onClick={cancelar}>
          Cancelar
        </button>
        <button className="boton con-icono" disabled={enviando}>
          <Send aria-hidden size={16} />
          {enviando ? 'Enviando…' : 'Enviar'}
        </button>
      </div>
    </form>
  );
}

'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { BadgeCheck, Building2, HandHeart, Search, ShieldAlert, User, Users } from 'lucide-react';
import { API_URL } from '@/lib/api';
import { logros, type Certificado } from '@/lib/certificadoPdf';

interface Persona {
  tipo: 'donante' | 'voluntario';
  categoria: string;
  nombre: string;
  desde?: string | null;
  datos: Certificado['datos'];
}

type Verificacion = ({ valido: true } & Certificado) | { valido: false };

const fecha = (v?: string | null) => (v ? new Date(v).toLocaleDateString('es-BO', { timeZone: 'America/La_Paz', dateStyle: 'long' }) : '');
const mesAnio = (v?: string | null) => (v ? new Date(v).toLocaleDateString('es-BO', { timeZone: 'America/La_Paz', month: 'long', year: 'numeric' }) : '');

function Icono({ p }: { p: Pick<Persona, 'tipo' | 'categoria'> }) {
  if (p.tipo === 'voluntario') return <HandHeart aria-hidden size={22} />;
  return p.categoria === 'persona' ? <User aria-hidden size={22} /> : <Building2 aria-hidden size={22} />;
}

function Verificar() {
  const params = useSearchParams();
  const [codigo, setCodigo] = useState(params.get('codigo') ?? '');
  const [res, setRes] = useState<Verificacion | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState('');

  const verificar = async (c: string) => {
    if (!c.trim()) return;
    setBuscando(true);
    setError('');
    setRes(null);
    try {
      const r = await fetch(`${API_URL}/certificados/verificar/${encodeURIComponent(c.trim())}`);
      if (!r.ok) throw new Error();
      setRes(await r.json());
    } catch {
      setError('No pudimos consultar el sistema en este momento. Vuelve a intentar en un minuto.');
    } finally {
      setBuscando(false);
    }
  };

  useEffect(() => {
    const c = params.get('codigo');
    if (c) verificar(c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="rec-verificar" id="verificar" aria-labelledby="verificar-titulo">
      <h2 id="verificar-titulo">Verificar un certificado</h2>
      <p>Escribe el código que aparece en el certificado (por ejemplo BAB-7KQ2-M4XD-9PRT) o escanea su código QR.</p>
      <form
        className="rec-verificar-form"
        onSubmit={(e) => {
          e.preventDefault();
          verificar(codigo);
        }}
      >
        <input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="BAB-XXXX-XXXX-XXXX" aria-label="Código del certificado" autoCapitalize="characters" spellCheck={false} />
        <button className="boton" disabled={buscando}>
          <Search aria-hidden size={18} /> {buscando ? 'Buscando…' : 'Verificar'}
        </button>
      </form>
      {error ? <div className="error" role="alert">{error}</div> : null}
      {res ? (
        res.valido ? (
          <div className="rec-resultado valido" role="status">
            <BadgeCheck aria-hidden size={30} />
            <div>
              <strong>Certificado válido</strong>
              <p>
                Emitido por el Banco de Alimentos de Bolivia el {fecha(res.emitido)} a <b>{res.nombre}</b>,{' '}
                {res.tipo === 'donante' ? 'como donante' : 'como voluntario o voluntaria'}
                {res.desde ? `, que ayuda desde ${mesAnio(res.desde)}` : ''}.
              </p>
              <ul>
                {logros(res).map((l) => (
                  <li key={l.texto}>
                    <strong>{l.cifra}</strong> {l.texto}
                  </li>
                ))}
              </ul>
              <code>{res.codigo}</code>
            </div>
          </div>
        ) : (
          <div className="rec-resultado invalido" role="status">
            <ShieldAlert aria-hidden size={30} />
            <div>
              <strong>No encontramos ese código</strong>
              <p>Revisa que esté bien escrito. Si el problema sigue, el certificado no fue emitido por el Banco.</p>
            </div>
          </div>
        )
      ) : null}
    </section>
  );
}

export default function ReconocimientosPage() {
  const [lista, setLista] = useState<Persona[] | null>(null);
  const [certificados, setCertificados] = useState(0);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/certificados/reconocimientos`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setLista(d.data);
        setCertificados(d.certificados);
      })
      .catch(() => setFallo(true));
  }, []);

  const donantes = lista?.filter((p) => p.tipo === 'donante') ?? [];
  const voluntarios = lista?.filter((p) => p.tipo === 'voluntario') ?? [];
  const kg = donantes.reduce((s, p) => s + p.datos.kg, 0);

  const grupo = (titulo: string, personas: Persona[], vacio: string) => (
    <section className="rec-grupo" aria-label={titulo}>
      <h2>{titulo}</h2>
      {personas.length === 0 ? (
        <p className="rec-vacio">{vacio}</p>
      ) : (
        <ul className="rec-tarjetas">
          {personas.map((p) => (
            <li key={`${p.tipo}-${p.nombre}`} className="rec-tarjeta">
              <span className="rec-tarjeta-icono">
                <Icono p={p} />
              </span>
              <div>
                <strong>{p.nombre}</strong>
                <small>{p.desde ? `Ayuda desde ${mesAnio(p.desde)}` : 'Ayuda al Banco'}</small>
                <ul>
                  {logros({ ...p, codigo: '', emitido: '' }).slice(0, 3).map((l) => (
                    <li key={l.texto}>
                      <b>{l.cifra}</b> {l.texto}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <div className="rec">
      <header className="rec-cabecera">
        <div className="rec-ancho rec-cabecera-fila">
          <Link href="/bienvenida" className="rec-marca">
            <img src="/marca/jucumari-icono.svg" alt="" width={44} height={44} />
            <span>Banco de Alimentos de Bolivia</span>
          </Link>
          <Link href="/registro" className="boton">
            Quiero ayudar
          </Link>
        </div>
      </header>
      <main className="rec-ancho">
        <section className="rec-portada">
          <h1>Quienes ayudan</h1>
          <p>
            Empresas, familias y voluntarios que hacen posible que alimentos en buen estado lleguen a quienes más los necesitan. Cada
            nombre aparece porque esa persona o institución aceptó mostrarlo, y sus cifras salen del registro del Banco.
          </p>
          {lista ? (
            <dl className="rec-cifras">
              <div>
                <dt>donantes reconocidos</dt>
                <dd>{donantes.length}</dd>
              </div>
              <div>
                <dt>kg donados por ellos</dt>
                <dd>{kg.toLocaleString('es-BO', { maximumFractionDigits: 0 })}</dd>
              </div>
              <div>
                <dt>voluntarios reconocidos</dt>
                <dd>{voluntarios.length}</dd>
              </div>
              <div>
                <dt>certificados emitidos</dt>
                <dd>{certificados}</dd>
              </div>
            </dl>
          ) : null}
        </section>
        <Suspense>
          <Verificar />
        </Suspense>
        {fallo ? <div className="error">No pudimos traer la lista en este momento. El servidor puede estar despertando: recarga en un minuto.</div> : null}
        {!lista && !fallo ? <p className="rec-vacio">Cargando…</p> : null}
        {lista ? (
          <>
            {grupo('Donantes', donantes, 'Pronto verás aquí a las empresas y personas que donan.')}
            {grupo('Voluntarios', voluntarios, 'Pronto verás aquí a quienes dan su tiempo.')}
          </>
        ) : null}
        <p className="rec-nota">
          <Users aria-hidden size={16} /> ¿Donas o eres voluntario y quieres aparecer? Actívalo en «Mi cuenta». Puedes quitarlo cuando quieras.
          Lee el <Link href="/privacidad">aviso de privacidad</Link>.
        </p>
      </main>
    </div>
  );
}

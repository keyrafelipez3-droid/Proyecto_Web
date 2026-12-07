'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowRight, Building2, HandHeart, HeartHandshake, PackageCheck, Scale, Truck, Users, Weight } from 'lucide-react';
import { API_URL } from '@/lib/api';
import { IlustracionAndina } from '@/components/IlustracionAndina';
import { puede3D, Viaje } from '@/components/viaje/Viaje';
import { Canasta3D } from '@/components/canasta/Canasta3D';
import { BotonWhatsApp } from '@/components/BotonWhatsApp';
import './bienvenida.css';

/*
 * Valor de referencia para la calculadora. El BAB no publica un costo por plato, así que usamos
 * el precio más bajo de un almuerzo completo en mercados y comedores populares en 2026 (Bs 15),
 * según la prensa boliviana (Unitel y Red Uno). Si el Banco tiene su propio costo, cámbialo aquí.
 */
const BS_POR_PLATO = 15;
const FUENTE_PLATO = {
  texto: 'Unitel, 2026',
  url: 'https://unitel.bo/noticias/economia/sube-el-precio-del-almuerzo-y-cambia-el-menu-de-comedores-populares-de-la-paz-y-el-alto-IP20854419',
};
/* Platos que se calculan por familia (una familia de 4, un día con 2 comidas). */
const PLATOS_POR_FAMILIA_DIA = 8;

const salida = [0.16, 1, 0.3, 1] as const;

interface Impacto {
  kgRecibidos: number;
  personasBeneficiadas: number;
  entregas: number;
  organizaciones: number;
  actualizado: string;
}

export default function Bienvenida() {
  return (
    <div className="bv">
      <a href="#portada" className="saltar">
        Saltar al contenido
      </a>
      <Barra />
      <main>
        <Portada />
        <Cifras />
        <Recorrido />
        <Calculadora />
        <Cierre />
      </main>
      <Pie />
      <BotonWhatsApp />
    </div>
  );
}

/* ---------- Barra de navegación: se compacta al bajar ---------- */
function Barra() {
  const { scrollY, scrollYProgress } = useScroll();
  const avance = useSpring(scrollYProgress, { stiffness: 160, damping: 30, restDelta: 0.001 });
  const [compacta, setCompacta] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => setCompacta(y > 40));

  return (
    <header className={`bv-barra${compacta ? ' compacta' : ''}`}>
      <div className="bv-ancho bv-barra-fila">
        <Link href="/bienvenida" className="bv-marca">
          <img src="/marca/jucumari-icono.svg" alt="" width={40} height={40} />
          <span>
            Banco de Alimentos <small>de Bolivia</small>
          </span>
        </Link>
        <nav aria-label="Secciones" className="bv-nav">
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#impacto">Impacto</a>
          <a href="#calcula">Calcula tu aporte</a>
          <Link href="/login">Ingresar</Link>
        </nav>
        <Link href="/registro" className="bv-boton bv-boton-brillo">
          <HandHeart aria-hidden size={18} />
          Donar ahora
        </Link>
      </div>
      <motion.span className="bv-avance" style={{ scaleX: avance }} aria-hidden="true" />
    </header>
  );
}

/* ---------- Portada ---------- */
const TITULO = ['Que ningún alimento', 'se pierda mientras', 'alguien tenga hambre.'];

function Portada() {
  const reducir = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const desplazo = useTransform(scrollYProgress, [0, 1], [0, reducir ? 0 : 90]);
  const mx = useSpring(0, { stiffness: 80, damping: 18 });
  const my = useSpring(0, { stiffness: 80, damping: 18 });
  const y = useTransform(() => desplazo.get() + my.get());
  const giro = useTransform(mx, [-14, 14], [-1.2, 1.2]);
  const [con3D, setCon3D] = useState(false);
  useEffect(() => setCon3D(puede3D()), []);
  const sin3D = useCallback(() => setCon3D(false), []);
  let palabra = 0;

  const mover = (e: React.PointerEvent<HTMLElement>) => {
    if (reducir || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width - 0.5) * 28);
    my.set(((e.clientY - r.top) / r.height - 0.5) * 20);
  };
  const soltar = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <section className="bv-portada" id="portada" ref={ref} onPointerMove={mover} onPointerLeave={soltar}>
      <div className="bv-ancho bv-portada-grid">
        <div>
          <h1 className="bv-titulo">
            {TITULO.map((linea) => (
              <span key={linea} className="bv-linea">
                {linea.split(' ').map((p) => {
                  const k = palabra++;
                  return (
                    <span key={`${p}-${k}`} className="bv-mascara">
                      <motion.span
                        className="bv-palabra"
                        initial={reducir ? false : { y: '110%', rotate: 4 }}
                        animate={{ y: 0, rotate: 0 }}
                        transition={{ duration: 0.85, ease: salida, delay: 0.08 + k * 0.055 }}
                      >
                        {p}
                      </motion.span>
                    </span>
                  );
                })}
              </span>
            ))}
          </h1>
          <motion.p
            className="bv-bajada"
            initial={reducir ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: salida, delay: 0.55 }}
          >
            En Bolivia se pierden toneladas de comida apta mientras comedores, hogares y albergues esperan. Recibimos lo que
            empresas y personas donan, lo guardamos con cuidado y lo llevamos a quienes lo necesitan, con cada kilo
            registrado de principio a fin.
          </motion.p>
          <motion.div
            className="bv-acciones"
            initial={reducir ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: salida, delay: 0.7 }}
          >
            <Link href="/registro" className="bv-boton grande">
              Quiero donar alimentos
            </Link>
            <a href="#como-funciona" className="bv-enlace">
              Ver cómo trabajamos <ArrowRight aria-hidden size={18} />
            </a>
          </motion.div>
        </div>
        {con3D ? (
          <Canasta3D quieta={!!reducir} alFallar={sin3D} />
        ) : (
          <motion.div className="bv-ilustracion" style={{ x: mx, y, rotate: giro }}>
            <IlustracionAndina />
          </motion.div>
        )}
      </div>
    </section>
  );
}

/* ---------- Cifras reales, con conteo al entrar en pantalla ---------- */
function Cifras() {
  const reducir = useReducedMotion();
  const [datos, setDatos] = useState<Impacto | null>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/informes/impacto`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setDatos)
      .catch(() => setFallo(true));
  }, []);

  if (fallo) return null;

  const cifras = datos
    ? [
        { valor: datos.kgRecibidos, sufijo: ' kg', texto: 'de alimentos recibidos y registrados', icono: Weight },
        { valor: datos.personasBeneficiadas, sufijo: '', texto: 'personas alcanzadas con entregas', icono: Users },
        { valor: datos.entregas, sufijo: '', texto: 'entregas con comprobante firmado', icono: Truck },
        { valor: datos.organizaciones, sufijo: '', texto: 'organizaciones sociales verificadas', icono: HeartHandshake },
      ]
    : [];

  return (
    <section className="bv-cifras" id="impacto" aria-labelledby="impacto-titulo">
      <div className="bv-ancho">
        <h2 id="impacto-titulo" className="bv-h2">
          Lo que ya movimos juntos
        </h2>
        <p className="bv-contexto">
          En Bolivia, el 23,1 % de la población está subalimentada (FAO, 2023), mientras alimentos en buen estado se
          desperdician todos los días.
        </p>
        <p className="bv-nota">
          Cifras tomadas en este momento del sistema del Banco
          {datos ? `, al ${new Date(datos.actualizado).toLocaleDateString('es-BO', { timeZone: 'America/La_Paz' })}` : ''}.
        </p>
        <dl className="bv-cifras-grid">
          {cifras.map((c, i) => (
            <motion.div
              key={c.texto}
              className="bv-cifra"
              initial={reducir ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, ease: salida, delay: i * 0.08 }}
            >
              <dt>{c.texto}</dt>
              <dd>
                <span className="bv-cifra-icono" aria-hidden="true">
                  <c.icono size={20} />
                </span>
                <Contador hasta={c.valor} sufijo={c.sufijo} />
              </dd>
            </motion.div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Contador({ hasta, sufijo }: { hasta: number; sufijo: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visto = useInView(ref, { once: true, amount: 0.6 });
  const reducir = useReducedMotion();
  const [valor, setValor] = useState(reducir ? hasta : 0);

  useEffect(() => {
    if (!visto) return;
    if (reducir) {
      setValor(hasta);
      return;
    }
    const control = animate(0, hasta, { duration: 1.6, ease: salida, onUpdate: (v) => setValor(Math.round(v)) });
    return () => control.stop();
  }, [visto, hasta, reducir]);

  return (
    <span ref={ref} className="bv-numero">
      <span aria-hidden="true">
        {valor.toLocaleString('es-BO')}
        {sufijo}
      </span>
      <span className="sr-only">
        {hasta.toLocaleString('es-BO')}
        {sufijo}
      </span>
    </span>
  );
}

/* ---------- Recorrido en 3D, o los pasos si el equipo no puede con él ---------- */
function Recorrido() {
  const reducir = useReducedMotion();
  const [modo, setModo] = useState<'pasos' | '3d'>('pasos');
  useEffect(() => {
    if (!reducir && puede3D()) setModo('3d');
  }, [reducir]);
  const alFallar = useCallback(() => setModo('pasos'), []);
  return modo === '3d' && !reducir ? <Viaje alFallar={alFallar} /> : <ComoFunciona />;
}

/* ---------- Cómo funciona: la línea se dibuja al bajar ---------- */
const PASOS = [
  {
    icono: Scale,
    titulo: 'Recibimos y pesamos',
    texto:
      'Cada donación llega a una bodega o punto de acopio. La pesamos, apartamos lo que no está apto y registramos quién la dio.',
  },
  {
    icono: PackageCheck,
    titulo: 'Clasificamos en lotes',
    texto:
      'Cada producto se guarda como un lote con su fecha de vencimiento y su lugar. Lo que vence antes sale primero.',
  },
  {
    icono: Truck,
    titulo: 'Entregamos con comprobante',
    texto:
      'Comedores, hogares y albergues verificados piden lo que necesitan. Cada entrega queda firmada, y el donante puede ver adónde llegó su aporte.',
  },
];

function ComoFunciona() {
  const ref = useRef<HTMLOListElement>(null);
  const reducir = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 55%'] });
  const escala = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <section className="bv-pasos" id="como-funciona" aria-labelledby="pasos-titulo">
      <div className="bv-ancho bv-pasos-grid">
        <div className="bv-pasos-intro">
          <h2 id="pasos-titulo" className="bv-h2">
            Del almacén a la mesa, sin perder el rastro
          </h2>
          <p>
            Todo lo que entra y sale queda registrado. Por eso podemos decirle a cada donante cuántas personas recibieron
            lo que dio.
          </p>
        </div>
        <ol className="bv-pasos-lista" ref={ref}>
          <span className="bv-pasos-riel" aria-hidden="true">
            <motion.span className="bv-pasos-trazo" style={{ scaleY: reducir ? 1 : escala }} />
          </span>
          {PASOS.map((p, i) => (
            <motion.li
              key={p.titulo}
              className="bv-paso"
              initial={reducir ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, ease: salida, delay: i * 0.05 }}
            >
              <span className="bv-paso-icono" aria-hidden="true">
                <p.icono size={22} />
              </span>
              <div>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------- Calculadora de aporte ---------- */
const MONTOS = [70, 150, 300, 600];

function Calculadora() {
  const [monto, setMonto] = useState(150);
  const platos = Math.floor(monto / BS_POR_PLATO);
  const familias = Math.max(1, Math.round(platos / PLATOS_POR_FAMILIA_DIA));

  return (
    <section className="bv-calcula" id="calcula" aria-labelledby="calcula-titulo">
      <div className="bv-ancho bv-calcula-grid">
        <div>
          <h2 id="calcula-titulo" className="bv-h2">
            ¿Cuánto alcanza tu aporte?
          </h2>
          <p>
            Con el dinero que recibe, el Banco cubre lo que las donaciones en especie no alcanzan: transporte, bodega y
            los alimentos que faltan. Elige un monto y mira a cuántos platos equivale.
          </p>
          <div className="bv-montos" role="group" aria-label="Montos sugeridos">
            {MONTOS.map((m) => (
              <button
                key={m}
                type="button"
                className={m === monto ? 'activo' : ''}
                aria-pressed={m === monto}
                onClick={() => setMonto(m)}
              >
                Bs {m}
              </button>
            ))}
          </div>
          <label className="bv-deslizador">
            <span>
              Monto: <strong>Bs {monto.toLocaleString('es-BO')}</strong>
            </span>
            <input
              type="range"
              min={15}
              max={1500}
              step={10}
              value={monto}
              onChange={(e) => setMonto(Number(e.target.value))}
              style={{ '--lleno': `${((monto - 15) / (1500 - 15)) * 100}%` } as React.CSSProperties}
            />
          </label>
        </div>
        <div className="bv-resultado" aria-live="polite">
          <p className="bv-resultado-fila">
            <NumeroSuave valor={platos} />
            <span>platos de comida</span>
          </p>
          <span className="bv-resultado-separador" aria-hidden="true" />
          <p className="bv-resultado-fila secundaria">
            <NumeroSuave valor={familias} />
            <span>{familias === 1 ? 'familia alimentada por un día' : 'familias alimentadas por un día'}</span>
          </p>
          <p className="bv-nota">
            Estimación: Bs {BS_POR_PLATO} por plato, el precio más bajo de un almuerzo completo en mercados y comedores
            populares (<a href={FUENTE_PLATO.url}>{FUENTE_PLATO.texto}</a>), y una familia de 4 con 2 comidas al día.
          </p>
          <Link href="/registro" className="bv-boton">
            Quiero aportar
          </Link>
        </div>
      </div>
    </section>
  );
}

function NumeroSuave({ valor }: { valor: number }) {
  const reducir = useReducedMotion();
  const mv = useMotionValue(valor);
  const suave = useSpring(mv, { stiffness: 140, damping: 22 });
  const [mostrado, setMostrado] = useState(valor);

  useEffect(() => mv.set(valor), [mv, valor]);
  useMotionValueEvent(suave, 'change', (v) => setMostrado(Math.round(v)));

  return <strong className="bv-numero">{(reducir ? valor : mostrado).toLocaleString('es-BO')}</strong>;
}

/* ---------- Cierre ---------- */
function Cierre() {
  return (
    <section className="bv-cierre" aria-labelledby="cierre-titulo">
      <div className="bv-ancho">
        <h2 id="cierre-titulo" className="bv-h2 claro">
          Súmate a la red
        </h2>
        <div className="bv-cierre-grid">
          <article className="bv-cierre-caso">
            <span className="bv-cierre-icono" aria-hidden="true">
              <Building2 size={24} />
            </span>
            <h3>Empresas y productores</h3>
            <p>¿Tienes alimento apto que no vas a vender? Lo recogemos o lo recibes en nuestras bodegas, y te mostramos adónde llegó.</p>
            <BotonMagnetico href="/registro">Registrar mi empresa</BotonMagnetico>
          </article>
          <article className="bv-cierre-caso">
            <span className="bv-cierre-icono" aria-hidden="true">
              <HandHeart size={24} />
            </span>
            <h3>Comedores, hogares y albergues</h3>
            <p>Si alimentas a personas en situación vulnerable, regístrate. Verificamos tu organización y podrás pedir alimentos.</p>
            <BotonMagnetico href="/registro">Registrar mi organización</BotonMagnetico>
          </article>
        </div>
      </div>
    </section>
  );
}

function BotonMagnetico({ href, children }: { href: string; children: React.ReactNode }) {
  const reducir = useReducedMotion();
  const x = useSpring(0, { stiffness: 200, damping: 15 });
  const y = useSpring(0, { stiffness: 200, damping: 15 });

  const mover = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (reducir || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * 0.25);
    y.set((e.clientY - (r.top + r.height / 2)) * 0.35);
  };
  const soltar = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.span style={{ x, y, display: 'inline-block' }}>
      <Link href={href} className="bv-boton claro" onPointerMove={mover} onPointerLeave={soltar}>
        {children} <ArrowRight aria-hidden size={18} />
      </Link>
    </motion.span>
  );
}

function Pie() {
  return (
    <footer className="bv-pie">
      <div className="bv-ancho bv-pie-grid">
        <div className="bv-pie-marca">
          <img src="/marca/jucumari-icono.svg" alt="" width={44} height={44} />
          <p>
            <strong>Banco de Alimentos de Bolivia</strong>
            El primer banco de alimentos del país, nacido en 2017 en Cochabamba.
          </p>
        </div>
        <nav aria-label="Secciones de la página" className="bv-pie-columna">
          <h3>La página</h3>
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#impacto">Impacto</a>
          <a href="#calcula">Calcula tu aporte</a>
        </nav>
        <nav aria-label="Cuenta" className="bv-pie-columna">
          <h3>Tu cuenta</h3>
          <Link href="/registro">Registrarme</Link>
          <Link href="/login">Ingresar al sistema</Link>
          <Link href="/terminos">Términos y condiciones</Link>
          <Link href="/privacidad">Aviso de privacidad</Link>
        </nav>
      </div>
      <div className="bv-ancho bv-pie-final">
        <span>© {new Date().getFullYear()} Banco de Alimentos de Bolivia</span>
        <span>Hecho en Bolivia</span>
      </div>
    </footer>
  );
}

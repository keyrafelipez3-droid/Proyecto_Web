'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'motion/react';
import type { Escena } from './escena';

export const PARADAS = [
  {
    titulo: 'Llega la donación',
    texto:
      'Un supermercado, un productor o una familia avisa lo que va a dar. El camión llega al almacén y la donación queda anotada con el nombre de quien la dio.',
  },
  {
    titulo: 'La pesamos y revisamos',
    texto:
      'Cada kilo queda registrado. Lo que no está apto se aparta con su motivo y nunca entra al inventario.',
  },
  {
    titulo: 'Se guarda como lote',
    texto:
      'Con su fecha de vencimiento y su lugar en el estante. El semáforo avisa qué vence primero, y eso es lo que sale antes.',
  },
  {
    titulo: 'Una organización la pide',
    texto:
      'Comedores, hogares y albergues verificados piden lo que necesitan desde su cuenta. El banco aprueba y prepara el pedido.',
  },
  {
    titulo: 'Llega a la mesa',
    texto:
      'La entrega sale con comprobante firmado, y quien donó puede ver a cuántas personas llegó lo que dio.',
  },
];

const TOTAL = 4.5;

export function puede3D() {
  try {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    if (nav.connection?.saveData) return false;
    if (nav.deviceMemory && nav.deviceMemory < 4) return false;
    if ((nav.hardwareConcurrency || 8) < 4) return false;
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function Viaje({ alFallar }: { alFallar: () => void }) {
  const seccion = useRef<HTMLElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const escena = useRef<Escena | null>(null);
  const [parada, setParada] = useState(0);
  const [lista, setLista] = useState(false);
  const { scrollYProgress } = useScroll({ target: seccion, offset: ['start start', 'end end'] });
  const trazo = useSpring(useTransform(scrollYProgress, [0, 4 / TOTAL], [0, 1], { clamp: true }), { stiffness: 140, damping: 28 });

  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    escena.current?.progreso(p);
    const s = Math.min(4, p * TOTAL);
    setParada(Math.max(0, Math.min(4, Math.floor(s + 0.25))));
  });

  useEffect(() => {
    let vivo = true;
    let observador: IntersectionObserver | undefined;
    let medidor: ResizeObserver | undefined;
    import('./escena')
      .then(({ crearEscena }) => {
        const canvas = lienzo.current;
        if (!vivo || !canvas) return;
        const e = crearEscena(canvas);
        escena.current = e;
        const medir = () => e.tamano(canvas.clientWidth, canvas.clientHeight);
        medir();
        medidor = new ResizeObserver(medir);
        medidor.observe(canvas);
        observador = new IntersectionObserver(
          ([x]) => {
            e.activa(x.isIntersecting);
            /* Durante el recorrido el botón de WhatsApp se aparta para no tapar los pasos */
            document.documentElement.classList.toggle('en-recorrido', x.isIntersecting);
          },
          { rootMargin: '100px' },
        );
        if (seccion.current) observador.observe(seccion.current);
        e.progreso(scrollYProgress.get());
        setLista(true);
      })
      .catch(() => vivo && alFallar());
    return () => {
      vivo = false;
      observador?.disconnect();
      medidor?.disconnect();
      document.documentElement.classList.remove('en-recorrido');
      escena.current?.destruir();
      escena.current = null;
    };
  }, [alFallar, scrollYProgress]);

  const irA = (k: number) => {
    const el = seccion.current;
    if (!el) return;
    const recorrido = el.offsetHeight - window.innerHeight;
    const inicio = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: inicio + ((k + 0.1) / TOTAL) * recorrido, behavior: 'smooth' });
  };

  const p = PARADAS[parada];

  return (
    <section className="bv-viaje" id="como-funciona" ref={seccion} aria-labelledby="viaje-titulo">
      <div className="bv-viaje-fijo">
        <canvas ref={lienzo} className={`bv-viaje-lienzo${lista ? ' lista' : ''}`} aria-hidden="true" />
        <div className="bv-ancho bv-viaje-capa">
          <div className="bv-viaje-encabezado">
            <h2 id="viaje-titulo" className="bv-h2">
              El viaje de un alimento
            </h2>
            <a href="#calcula" className="bv-viaje-saltar">
              Saltar el recorrido
            </a>
          </div>

          <ol className="sr-only">
            {PARADAS.map((x) => (
              <li key={x.titulo}>
                <strong>{x.titulo}.</strong> {x.texto}
              </li>
            ))}
          </ol>

          <div className="bv-viaje-tarjeta" aria-hidden="true">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={parada}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="bv-viaje-numero">{parada + 1} de 5</span>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </motion.div>
            </AnimatePresence>
          </div>

          <span className="bv-viaje-riel" aria-hidden="true">
            <motion.span className="bv-viaje-trazo" style={{ scaleX: trazo }} />
          </span>
          <nav className="bv-viaje-paradas" aria-label="Partes del recorrido">
            {PARADAS.map((x, k) => (
              <button
                key={x.titulo}
                type="button"
                className={k === parada ? 'activa' : undefined}
                aria-current={k === parada ? 'step' : undefined}
                onClick={() => irA(k)}
              >
                <span className="bv-viaje-punto" aria-hidden="true" />
                <span className="bv-viaje-etiqueta">{x.titulo}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}

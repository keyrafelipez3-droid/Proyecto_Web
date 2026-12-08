'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { AnimacionBanco } from '@/components/AnimacionBanco';
import type { Escena } from './escena';
import { PARADAS, puede3D } from './Viaje';

/* Cada parada: unos segundos en movimiento y otros quieta para que se lea. */
const MOVER = 3.6;
const QUIETA = 2.6;
const POR_PARADA = MOVER + QUIETA;
const FINAL = 3.5;
const PARADAS_3D = 4; // la escena va de la parada 0 a la 4
const CICLO = PARADAS_3D * POR_PARADA + FINAL;
const suave = (x: number) => x * x * (3 - 2 * x);

/**
 * El viaje de una donación en 3D (la misma escena del recorrido de la portada), en bucle y sin scroll.
 * Si el equipo no puede con WebGL o la persona prefiere menos movimiento, se queda la animación plana.
 */
export function Login3D() {
  const reducir = useReducedMotion();
  const [modo, setModo] = useState<'plano' | '3d'>('plano');
  const alFallar = useCallback(() => setModo('plano'), []);
  useEffect(() => {
    if (!reducir && puede3D()) setModo('3d');
  }, [reducir]);
  return modo === '3d' && !reducir ? <Escena3D alFallar={alFallar} /> : <AnimacionBanco />;
}

function Escena3D({ alFallar }: { alFallar: () => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [lista, setLista] = useState(false);
  const [visible, setVisible] = useState(true);
  const [parada, setParada] = useState(0);

  useEffect(() => {
    let vivo = true;
    let escena: Escena | null = null;
    let medidor: ResizeObserver | undefined;
    let observador: IntersectionObserver | undefined;
    let reloj = 0;
    const canvas = lienzo.current;
    if (!canvas) return;

    import('./escena')
      .then(({ crearEscena }) => {
        if (!vivo) return;
        escena = crearEscena(canvas);
        const e = escena;
        const medir = () => e.tamano(canvas.clientWidth, canvas.clientHeight);
        medir();
        medidor = new ResizeObserver(medir);
        medidor.observe(canvas);
        observador = new IntersectionObserver(([x]) => e.activa(x.isIntersecting && !document.hidden));
        observador.observe(canvas);
        e.activa(true);
        setLista(true);

        const inicio = performance.now();
        let ultimaParada = -1;
        const avanzar = () => {
          const t = ((performance.now() - inicio) / 1000) % CICLO;
          let s: number;
          if (t >= PARADAS_3D * POR_PARADA) s = PARADAS_3D;
          else {
            const k = Math.floor(t / POR_PARADA);
            const dentro = t - k * POR_PARADA;
            s = k + (dentro < QUIETA ? 0 : suave((dentro - QUIETA) / MOVER));
          }
          // Al final del ciclo se apaga, vuelve al inicio sin que se vea y se enciende otra vez
          const apagar = t > CICLO - 1.1 || t < 0.5;
          setVisible(!apagar);
          if (t > CICLO - 0.6 || t < 0.4) s = 0;
          e.progreso(s / 4.5);
          const p = Math.min(PARADAS.length - 1, Math.round(s));
          if (p !== ultimaParada) {
            ultimaParada = p;
            setParada(p);
          }
          reloj = requestAnimationFrame(avanzar);
        };
        reloj = requestAnimationFrame(avanzar);
      })
      .catch(() => vivo && alFallar());

    const pestana = () => escena?.activa(!document.hidden);
    document.addEventListener('visibilitychange', pestana);
    return () => {
      vivo = false;
      cancelAnimationFrame(reloj);
      document.removeEventListener('visibilitychange', pestana);
      medidor?.disconnect();
      observador?.disconnect();
      escena?.destruir();
    };
  }, [alFallar]);

  return (
    <div className="login-3d" aria-hidden>
      <div className="login-3d-marco">
        <canvas ref={lienzo} className={`login-3d-lienzo${lista && visible ? ' lista' : ''}`} />
        {!lista ? <span className="login-3d-cargando" /> : null}
      </div>
      <p className="login-3d-paso" key={parada}>
        <span>{parada + 1}</span>
        {PARADAS[parada].titulo}
      </p>
    </div>
  );
}

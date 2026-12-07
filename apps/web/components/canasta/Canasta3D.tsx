'use client';

import { useEffect, useRef, useState } from 'react';
import type { EscenaCanasta } from './escena-canasta';

/* Canasta 3D de la portada. Si el navegador no puede con WebGL, avisa con alFallar y la portada vuelve a la ilustración. */
export function Canasta3D({ quieta, alFallar }: { quieta: boolean; alFallar: () => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const escena = useRef<EscenaCanasta | null>(null);
  const [lista, setLista] = useState(false);

  useEffect(() => {
    let vivo = true;
    let observador: IntersectionObserver | undefined;
    let medidor: ResizeObserver | undefined;
    const canvas = lienzo.current;
    if (!canvas) return;
    import('./escena-canasta')
      .then(({ crearEscenaCanasta }) => crearEscenaCanasta(canvas, { quieta }))
      .then((e) => {
        if (!vivo) {
          e.destruir();
          return;
        }
        escena.current = e;
        const medir = () => e.tamano(canvas.clientWidth, canvas.clientHeight);
        medir();
        medidor = new ResizeObserver(medir);
        medidor.observe(canvas);
        observador = new IntersectionObserver(([x]) => e.activa(x.isIntersecting && !quieta));
        observador.observe(canvas);
        setLista(true);
      })
      .catch(() => vivo && alFallar());
    return () => {
      vivo = false;
      observador?.disconnect();
      medidor?.disconnect();
      escena.current?.destruir();
      escena.current = null;
    };
  }, [quieta, alFallar]);

  useEffect(() => {
    if (quieta) return;
    const mover = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return;
      escena.current?.puntero((ev.clientX / window.innerWidth - 0.5) * 2, (ev.clientY / window.innerHeight - 0.5) * 2);
    };
    window.addEventListener('pointermove', mover, { passive: true });
    return () => window.removeEventListener('pointermove', mover);
  }, [quieta]);

  return (
    <div className="bv-canasta" ref={caja}>
      <canvas
        ref={lienzo}
        className={`bv-canasta-lienzo${lista ? ' lista' : ''}`}
        role="img"
        aria-label="Canasta de mimbre con un aguayo, llena de pan, leche, frutas y verduras"
      />
    </div>
  );
}

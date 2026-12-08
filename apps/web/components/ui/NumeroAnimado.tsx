'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';

/*
 * Cuenta desde 0 hasta la cifra ya formateada (por ejemplo "1.250 kg" o "Bs 3.400,50") al entrar en pantalla.
 * Conserva el prefijo, el sufijo y los decimales del texto original.
 */
export function NumeroAnimado({ texto }: { texto: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visto = useInView(ref, { once: true, amount: 0.5 });
  const reducir = useReducedMotion();
  const partes = /^(.*?)(\d[\d.]*(?:,\d+)?)(.*)$/.exec(texto);
  const meta = partes ? Number(partes[2].replace(/\./g, '').replace(',', '.')) : NaN;
  const decimales = partes?.[2].includes(',') ? partes[2].split(',')[1].length : 0;
  const [valor, setValor] = useState(0);

  useEffect(() => {
    if (!visto || Number.isNaN(meta)) return;
    if (reducir) {
      setValor(meta);
      return;
    }
    const control = animate(0, meta, { duration: 1.4, ease: [0.16, 1, 0.3, 1], onUpdate: setValor });
    return () => control.stop();
  }, [visto, meta, reducir]);

  if (!partes || Number.isNaN(meta)) return <>{texto}</>;
  const mostrado = valor.toLocaleString('es-BO', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
  return (
    <span ref={ref}>
      <span aria-hidden="true">
        {partes[1] ? <small className="numero-afijo">{partes[1]}</small> : null}
        {mostrado}
        {partes[3] ? <small className="numero-afijo">{partes[3]}</small> : null}
      </span>
      <span className="sr-only">{texto}</span>
    </span>
  );
}

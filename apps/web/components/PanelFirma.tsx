'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser } from 'lucide-react';

interface Props {
  /** Recibe la firma como PNG (data URL), o null si se borró */
  alCambiar: (png: string | null) => void;
  etiqueta?: string;
}

/* Recuadro para firmar con el dedo, el lápiz o el mouse. Entrega la firma como imagen PNG. */
export function PanelFirma({ alCambiar, etiqueta = 'Dibuja tu firma' }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const dibujando = useRef(false);
  const ultimo = useRef<{ x: number; y: number } | null>(null);
  const trazos = useRef(0);
  const [vacio, setVacio] = useState(true);

  const preparar = useCallback(() => {
    const c = lienzo.current;
    if (!c) return;
    const escala = window.devicePixelRatio || 1;
    const r = c.getBoundingClientRect();
    c.width = Math.round(r.width * escala);
    c.height = Math.round(r.height * escala);
    const ctx = c.getContext('2d')!;
    ctx.scale(escala, escala);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1b2a4a';
    ctx.lineWidth = 2.4;
    trazos.current = 0;
    setVacio(true);
    alCambiar(null);
  }, [alCambiar]);

  useEffect(() => {
    preparar();
  }, [preparar]);

  const punto = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const empezar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dibujando.current = true;
    ultimo.current = punto(e);
    const ctx = e.currentTarget.getContext('2d')!;
    ctx.beginPath();
    ctx.arc(ultimo.current.x, ultimo.current.y, 1.1, 0, Math.PI * 2);
    ctx.fillStyle = '#1b2a4a';
    ctx.fill();
  };

  const mover = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dibujando.current || !ultimo.current) return;
    const p = punto(e);
    const ctx = e.currentTarget.getContext('2d')!;
    // El trazo se afina un poco con la presión del lápiz, si la hay
    ctx.lineWidth = e.pointerType === 'pen' && e.pressure > 0 ? 1.2 + e.pressure * 2.4 : 2.4;
    ctx.beginPath();
    ctx.moveTo(ultimo.current.x, ultimo.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ultimo.current = p;
  };

  const terminar = () => {
    if (!dibujando.current) return;
    dibujando.current = false;
    ultimo.current = null;
    trazos.current += 1;
    setVacio(false);
    alCambiar(lienzo.current!.toDataURL('image/png'));
  };

  return (
    <div className="firma">
      <div className="firma-cabecera">
        <span className="campo-etiqueta">{etiqueta}</span>
        <button type="button" className="boton secundario chico" onClick={preparar} disabled={vacio}>
          <Eraser aria-hidden size={16} /> Borrar
        </button>
      </div>
      <div className={`firma-lienzo${vacio ? ' vacio' : ''}`}>
        <canvas
          ref={lienzo}
          role="img"
          aria-label={vacio ? 'Recuadro de firma vacío' : 'Tu firma dibujada'}
          onPointerDown={empezar}
          onPointerMove={mover}
          onPointerUp={terminar}
          onPointerCancel={terminar}
        />
        <span className="firma-linea" aria-hidden />
        {vacio ? <span className="firma-pista" aria-hidden>Firma aquí con el dedo o el mouse</span> : null}
      </div>
    </div>
  );
}

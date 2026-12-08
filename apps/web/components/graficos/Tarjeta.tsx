'use client';

import { useId } from 'react';
import './graficos.css';

interface Props {
  titulo: string;
  /** Una línea que explica cómo leer el gráfico */
  ayuda?: string;
  accion?: React.ReactNode;
  className?: string;
  children: (idTitulo: string) => React.ReactNode;
}

/* Marco común de todos los gráficos: título, ayuda de lectura y el contenido */
export function Tarjeta({ titulo, ayuda, accion, className = '', children }: Props) {
  const id = useId();
  return (
    <section className={`panel g-tarjeta ${className}`} aria-labelledby={`${id}-t`}>
      <header className="g-cabecera g-cabecera-fila">
        <div>
          <h2 id={`${id}-t`}>{titulo}</h2>
          {ayuda ? <p className="g-ayuda">{ayuda}</p> : null}
        </div>
        {accion}
      </header>
      {children(`${id}-t`)}
    </section>
  );
}

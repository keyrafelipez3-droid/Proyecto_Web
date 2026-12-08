'use client';

import { useEffect, useState } from 'react';

const iniciales = (nombre?: string) =>
  (nombre ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

/** Foto de perfil redonda; si no hay foto o el enlace falla, muestra las iniciales. */
export function Avatar({ nombre, foto, tamano = 40, className = '' }: { nombre?: string; foto?: string | null; tamano?: number; className?: string }) {
  const [fallo, setFallo] = useState(false);
  useEffect(() => setFallo(false), [foto]);
  const estilo = { width: tamano, height: tamano, fontSize: Math.round(tamano * 0.38) };
  return foto && !fallo ? (
    <img className={`avatar ${className}`} src={foto} alt="" width={tamano} height={tamano} style={estilo} onError={() => setFallo(true)} referrerPolicy="no-referrer" />
  ) : (
    <span className={`avatar avatar-iniciales ${className}`} style={estilo} aria-hidden>
      {iniciales(nombre)}
    </span>
  );
}

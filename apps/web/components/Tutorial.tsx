'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useSesion } from '@/lib/sesion';
import type { UsuarioSesion } from '@/lib/api';

interface Paso {
  titulo: string;
  texto: string;
  /** Selectores CSS: se resalta el primero que esté a la vista */
  objetivo?: string[];
}

const BANCO = ['administrador', 'coordinador'];

function pasosPara(u: UsuarioSesion): Paso[] {
  const primero = u.nombre.split(' ')[0];
  const pasos: Paso[] = [
    {
      titulo: `¡Hola, ${primero}!`,
      texto: 'Te mostramos el sistema del Banco de Alimentos en menos de un minuto. Puedes saltarlo y verlo cuando quieras desde Mi cuenta.',
    },
    {
      titulo: 'Tu menú',
      texto: 'Aquí están solo las secciones de tu rol. Cada una muestra lo suyo: por ejemplo, Productos es el catálogo (arroz, aceite) y Lotes son las cantidades reales que hay en bodega, con su código y vencimiento.',
      objetivo: ['[data-tour="menu"]', '.boton-menu'],
    },
    {
      titulo: 'Avisos con sonido',
      texto: 'Cuando llega algo nuevo o importante suena y aparece a la derecha, separado por temas: reclamos, solicitudes urgentes, dudas, vencimientos. La campana muestra cuántos no viste.',
      objetivo: ['.barra-superior .boton-avisos', '.barra-movil .boton-avisos'],
    },
    {
      titulo: 'Mensajes con el Banco',
      texto: BANCO.includes(u.rol)
        ? 'En Mensajes respondes los reclamos, dudas y pedidos urgentes de organizaciones, donantes y voluntarios, y puedes escribirles primero.'
        : 'En Mensajes escribes al Banco: un reclamo, una duda o algo urgente. Te avisamos con sonido cuando te respondan.',
      objetivo: ['.lateral a[href="/mensajes"]', '.boton-menu'],
    },
  ];
  if (BANCO.includes(u.rol) || u.rol === 'voluntario') {
    pasos.push({
      titulo: 'Tablas',
      texto: 'Todas las tablas se buscan, se filtran, se ordenan con un clic en el título y se descargan en Excel con el botón «Excel».',
    });
  } else if (u.rol === 'organizacion') {
    pasos.push({ titulo: 'Pedir alimentos', texto: 'En Solicitudes pides alimentos para tu organización y ves en qué estado está cada pedido.', objetivo: ['.lateral a[href="/solicitudes"]', '.boton-menu'] });
  } else if (u.rol === 'donante') {
    pasos.push({ titulo: 'Donar', texto: 'Desde el Inicio anuncias una donación y ves a cuántas personas llegó lo que donaste.', objetivo: ['.lateral a[href="/"]', '.boton-menu'] });
  }
  pasos.push({
    titulo: 'Tu cuenta',
    texto: 'Pon tu foto de perfil (archivo, enlace o cámara), cambia tu contraseña y elige el modo oscuro con la luna de arriba.',
    objetivo: ['.barra-superior .barra-perfil', '.barra-movil-acciones a[href="/cuenta"]'],
  });
  return pasos;
}

const visible = (el: Element | null): el is HTMLElement => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
};

/** Recorrido guiado la primera vez que alguien entra. Se repite desde Mi cuenta. */
export function Tutorial() {
  const { usuario } = useSesion();
  const [paso, setPaso] = useState(-1);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const clave = usuario ? `bab_tutorial_${usuario._id}` : '';
  // Memorizado: si se recalcula en cada render, `actual` cambia siempre y medir() entra en un bucle infinito (error React 185)
  const pasos = useMemo(() => (usuario ? pasosPara(usuario) : []), [usuario]);

  useEffect(() => {
    if (!clave || usuario?.terminosPendientes) return;
    if (!localStorage.getItem(clave)) {
      const t = setTimeout(() => setPaso(0), 900);
      return () => clearTimeout(t);
    }
  }, [clave, usuario?.terminosPendientes]);

  useEffect(() => {
    const iniciar = () => setPaso(0);
    window.addEventListener('bab:tutorial', iniciar);
    return () => window.removeEventListener('bab:tutorial', iniciar);
  }, []);

  const actual = paso >= 0 ? pasos[paso] : undefined;

  const medir = useCallback(() => {
    if (!actual?.objetivo) return setRect(null);
    const el = actual.objetivo.map((s) => document.querySelector(s)).find(visible);
    if (!el) return setRect(null);
    el.scrollIntoView({ block: 'nearest' });
    const r = el.getBoundingClientRect();
    // Solo actualiza si cambió la posición, para no volver a renderizar sin fin
    setRect((prev) =>
      prev && prev.top === r.top && prev.left === r.left && prev.width === r.width && prev.height === r.height ? prev : r,
    );
  }, [actual]);

  useLayoutEffect(() => {
    medir();
    if (!actual) return;
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [actual, medir]);

  const terminar = useCallback(() => {
    if (clave) localStorage.setItem(clave, new Date().toISOString());
    setPaso(-1);
  }, [clave]);

  useEffect(() => {
    if (!actual) return;
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') terminar();
      if (e.key === 'ArrowRight') setPaso((p) => (p < pasos.length - 1 ? p + 1 : p));
      if (e.key === 'ArrowLeft') setPaso((p) => Math.max(0, p - 1));
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [actual, pasos.length, terminar]);

  if (!actual) return null;

  // La burbuja va al lado del elemento resaltado, sin salirse de la pantalla
  const M = 12;
  const ancho = Math.min(360, window.innerWidth - 2 * M);
  let estilo: React.CSSProperties = { width: ancho };
  if (rect) {
    const derecha = rect.right + M + ancho < window.innerWidth;
    const abajo = rect.bottom + M + 220 < window.innerHeight;
    estilo = derecha && rect.height > 200
      ? { ...estilo, left: rect.right + M, top: Math.max(M, Math.min(rect.top + 40, window.innerHeight - 260)) }
      : {
          ...estilo,
          left: Math.max(M, Math.min(rect.left + rect.width / 2 - ancho / 2, window.innerWidth - ancho - M)),
          ...(abajo ? { top: rect.bottom + M } : { bottom: window.innerHeight - rect.top + M }),
        };
  }

  return (
    <div className="tutorial" role="dialog" aria-modal="true" aria-labelledby="tutorial-titulo" aria-describedby="tutorial-texto">
      {rect ? (
        <div
          className="tutorial-foco"
          style={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12 }}
          aria-hidden
        />
      ) : (
        <div className="tutorial-velo" aria-hidden />
      )}
      <div className={`tutorial-burbuja ${rect ? '' : 'centrada'}`} style={estilo}>
        <p className="tutorial-contador">
          Paso {paso + 1} de {pasos.length}
        </p>
        <h2 id="tutorial-titulo">{actual.titulo}</h2>
        <p id="tutorial-texto">{actual.texto}</p>
        <div className="tutorial-puntos" aria-hidden>
          {pasos.map((_, i) => (
            <span key={i} className={i === paso ? 'activo' : ''} />
          ))}
        </div>
        <div className="modal-botones">
          <button type="button" className="boton-texto" onClick={terminar}>
            Saltar
          </button>
          {paso > 0 ? (
            <button type="button" className="boton secundario" onClick={() => setPaso(paso - 1)}>
              Atrás
            </button>
          ) : null}
          <button type="button" className="boton" autoFocus onClick={() => (paso < pasos.length - 1 ? setPaso(paso + 1) : terminar())}>
            {paso < pasos.length - 1 ? 'Siguiente' : '¡Listo!'}
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useSesion } from '@/lib/sesion';
import { MENU, puedeVer } from '@/lib/menu';
import { etiqueta } from '@/lib/formato';

/** Estructura de la app: menú lateral + contenido. Manda al login si no hay sesión. */
export function Shell({ children }: { children: React.ReactNode }) {
  const { usuario, cargando, salir } = useSesion();
  const ruta = usePathname();
  const router = useRouter();
  const esLogin = ruta === '/login';

  useEffect(() => {
    if (!cargando && !usuario && !esLogin) router.replace('/login');
  }, [cargando, usuario, esLogin, router]);

  if (esLogin) return <>{children}</>;
  if (cargando || !usuario) return <div className="cargando-pantalla">Cargando…</div>;

  return (
    <div className="app">
      <aside className="lateral">
        <Link href="/" className="marca">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="marca-logo" src="/marca/jucumari-icono.svg" alt="" aria-hidden width={44} height={44} />
          <span>
            Banco de Alimentos
            <small>de Bolivia</small>
          </span>
        </Link>
        <nav>
          {MENU.map((g) => {
            const items = g.items.filter((i) => puedeVer(i, usuario.rol));
            if (items.length === 0) return null;
            return (
              <div key={g.grupo} className="menu-grupo">
                <span className="menu-titulo">{g.grupo}</span>
                {items.map((i) => (
                  <Link
                    key={i.href}
                    href={i.href}
                    className={`menu-item ${ruta === i.href || (i.href !== '/' && ruta.startsWith(i.href)) ? 'activo' : ''}`}
                  >
                    {i.texto}
                  </Link>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="usuario">
          <div>
            <strong>{usuario.nombre}</strong>
            <span>{etiqueta(usuario.rol)}</span>
          </div>
          <button
            className="boton-texto"
            onClick={() => {
              salir();
              router.replace('/login');
            }}
          >
            Salir
          </button>
        </div>
      </aside>
      <main className="contenido">{children}</main>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSesion } from '@/lib/sesion';
import { MENU, puedeVer } from '@/lib/menu';
import { LogOut, Menu as IconoMenu, Moon, Sun, X } from 'lucide-react';
import { AvisosProvider, BotonAvisos, useAvisos } from '@/components/avisos/Avisos';
import { Avatar } from '@/components/Avatar';
import { Tutorial } from '@/components/Tutorial';
import { guardarPreferencias, usePreferencias } from '@/lib/preferencias';
import { etiqueta } from '@/lib/formato';
import { AceptarTerminos } from '@/components/AceptarTerminos';

export function Shell({ children }: { children: React.ReactNode }) {
  const { usuario, cargando, salir } = useSesion();
  const ruta = usePathname();
  const router = useRouter();
  const esLogin = ['/login', '/registro', '/privacidad', '/terminos', '/bienvenida', '/reconocimientos', '/olvide', '/restablecer'].includes(ruta);
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => setMenuAbierto(false), [ruta]);

  useEffect(() => {
    if (!cargando && !usuario && !esLogin) router.replace(ruta === '/' ? '/bienvenida' : '/login');
  }, [cargando, usuario, esLogin, router]);

  if (esLogin) return <>{children}</>;
  if (cargando || !usuario) return <div className="cargando-pantalla">Cargando…</div>;
  if (usuario.terminosPendientes) return <AceptarTerminos />;
  const seccion = MENU.flatMap((g) => g.items)
    .filter((i) => i.href !== '/' && (ruta === i.href || ruta.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const sinAcceso = Boolean(seccion && !puedeVer(seccion, usuario.rol));

  return (
    <AvisosProvider>
      <Marco>

      <a href="#contenido" className="saltar">
        Saltar al contenido
      </a>
      <header className="barra-movil">
        <button
          className="boton-menu"
          aria-expanded={menuAbierto}
          aria-controls="menu-lateral"
          onClick={() => setMenuAbierto((v) => !v)}
        >
          {menuAbierto ? <X aria-hidden size={18} /> : <IconoMenu aria-hidden size={18} />}
          {menuAbierto ? 'Cerrar' : 'Menú'}
        </button>
        <img src="/marca/jucumari-icono.svg" alt="" width={32} height={32} />
        <span>Banco de Alimentos</span>
        <span className="barra-movil-acciones">
          <BotonTema />
          <BotonAvisos />
          <Link href="/cuenta" title="Mi cuenta">
            <Avatar nombre={usuario.nombre} foto={usuario.foto} tamano={32} />
          </Link>
        </span>
      </header>
      <aside className={`lateral ${menuAbierto ? 'abierto' : ''}`} id="menu-lateral">
        <Link href="/" className="marca">
          <img className="marca-logo" src="/marca/jucumari-icono.svg" alt="" aria-hidden width={44} height={44} />
          <span>
            Banco de Alimentos
            <small>de Bolivia</small>
          </span>
        </Link>
        <nav aria-label="Menú principal" data-tour="menu">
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
                    aria-current={ruta === i.href ? 'page' : undefined}
                  >
                    <i.icono aria-hidden size={18} strokeWidth={2} className="menu-icono" />
                    {i.texto}
                  </Link>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="usuario">
          <Avatar nombre={usuario.nombre} foto={usuario.foto} tamano={36} />
          <div>
            <strong>{usuario.nombre}</strong>
            <span>{etiqueta(usuario.rol)}</span>
          </div>
          <button
            className="boton-texto con-icono"
            onClick={() => {
              salir();
              router.replace('/login');
            }}
          >
            <LogOut aria-hidden size={16} />
            Salir
          </button>
        </div>
      </aside>
      <main className="contenido" id="contenido" tabIndex={-1}>
        <BarraSuperior />
        {sinAcceso ? (
          <div className="pagina">
            <h1>Esta sección no es para tu rol</h1>
            <p className="descripcion">
              Como {etiqueta(usuario.rol).toLowerCase()} no tienes acceso a {seccion?.texto}. Si lo necesitas, pídelo a la coordinación del Banco.
            </p>
            <Link href="/" className="boton">
              Volver al inicio
            </Link>
          </div>
        ) : (
          children
        )}
      </main>
      </Marco>
      <Tutorial />
    </AvisosProvider>
  );
}

function BotonTema() {
  const { tema } = usePreferencias();
  const [oscuro, setOscuro] = useState(false);
  useEffect(() => setOscuro(document.documentElement.dataset.tema === 'oscuro'), [tema]);
  return (
    <button
      type="button"
      className="boton-icono boton-tema"
      onClick={() => guardarPreferencias({ tema: oscuro ? 'claro' : 'oscuro' })}
      title={oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      aria-pressed={oscuro}
    >
      {oscuro ? <Sun aria-hidden size={18} /> : <Moon aria-hidden size={18} />}
      <span className="sr-only">Modo oscuro</span>
    </button>
  );
}

/** Contenedor de la app: deja lugar al panel de avisos cuando está fijo a la derecha. */
function Marco({ children }: { children: React.ReactNode }) {
  const avisos = useAvisos();
  return <div className={`app ${avisos?.fijo ? 'con-avisos-fijo' : ''}`}>{children}</div>;
}

/** Barra de arriba (escritorio): avisos, modo oscuro y la foto que lleva a Mi cuenta. */
function BarraSuperior() {
  const { usuario } = useSesion();
  if (!usuario) return null;
  return (
    <div className="barra-superior" data-tour="barra">
      <BotonTema />
      <BotonAvisos />
      <Link href="/cuenta" className="barra-perfil" title="Mi cuenta">
        <Avatar nombre={usuario.nombre} foto={usuario.foto} tamano={36} />
        <span className="barra-perfil-nombre">{usuario.nombre.split(' ')[0]}</span>
      </Link>
    </div>
  );
}

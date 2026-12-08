'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSesion } from '@/lib/sesion';
import { MENU, puedeVer } from '@/lib/menu';
import { Bell, LogOut, Menu as IconoMenu, X } from 'lucide-react';
import { api } from '@/lib/api';
import { etiqueta } from '@/lib/formato';
import { AceptarTerminos } from '@/components/AceptarTerminos';

export function Shell({ children }: { children: React.ReactNode }) {
  const { usuario, cargando, salir } = useSesion();
  const ruta = usePathname();
  const router = useRouter();
  const esLogin = ['/login', '/registro', '/privacidad', '/terminos', '/bienvenida', '/reconocimientos', '/olvide', '/restablecer'].includes(ruta);
  const [menuAbierto, setMenuAbierto] = useState(false);

  const [noLeidos, setNoLeidos] = useState(0);

  useEffect(() => setMenuAbierto(false), [ruta]);

  // Avisos sin leer: al cambiar de página y cada 2 minutos
  useEffect(() => {
    if (!usuario || usuario.terminosPendientes || esLogin) return;
    let vivo = true;
    const ver = () =>
      api<{ noLeidos: number }>('/avisos/mios?noLeidos=true')
        .then((r) => vivo && setNoLeidos(r.noLeidos))
        .catch(() => undefined);
    ver();
    const t = setInterval(ver, 120000);
    const alLeer = () => ver();
    window.addEventListener('bab-avisos', alLeer);
    return () => {
      vivo = false;
      clearInterval(t);
      window.removeEventListener('bab-avisos', alLeer);
    };
  }, [usuario, ruta, esLogin]);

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
    <div className="app">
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
        <Link href="/avisos" className="campana-avisos" aria-label={`Avisos: ${noLeidos} sin leer`}>
          <Bell aria-hidden size={20} />
          {noLeidos > 0 ? <span className="contador-avisos">{noLeidos > 99 ? '99+' : noLeidos}</span> : null}
        </Link>
      </header>
      <aside className={`lateral ${menuAbierto ? 'abierto' : ''}`} id="menu-lateral">
        <Link href="/" className="marca">
          <img className="marca-logo" src="/marca/jucumari-icono.svg" alt="" aria-hidden width={44} height={44} />
          <span>
            Banco de Alimentos
            <small>de Bolivia</small>
          </span>
        </Link>
        <nav aria-label="Menú principal">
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
          <div>
            <strong>{usuario.nombre}</strong>
            <span>{etiqueta(usuario.rol)}</span>
          </div>
          <Link href="/avisos" className="campana-avisos" aria-label={`Avisos: ${noLeidos} sin leer`}>
            <Bell aria-hidden size={18} />
            {noLeidos > 0 ? <span className="contador-avisos">{noLeidos > 99 ? '99+' : noLeidos}</span> : null}
          </Link>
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
    </div>
  );
}

'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { useSesion } from '@/lib/sesion';
import { AnimacionBanco } from '@/components/AnimacionBanco';
import { esEmail } from '@/lib/validacion';

export default function LoginPage() {
  const { entrar } = useSesion();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [tocado, setTocado] = useState({ email: false, password: false });
  const [error, setError] = useState('');
  const [inactividad] = useState(() => typeof window !== 'undefined' && window.location.search.includes('motivo=inactividad'));
  const [enviando, setEnviando] = useState(false);

  const errores = {
    email: !email.trim() ? 'Escribe tu email' : !esEmail(email) ? 'El email no tiene un formato válido (ejemplo: nombre@bab.bo)' : '',
    password: !password ? 'Escribe tu contraseña' : '',
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setTocado({ email: true, password: true });
    setError('');
    if (errores.email || errores.password) return;
    setEnviando(true);
    try {
      await entrar(email.trim(), password);
      router.replace('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="login">
      <section className="login-lado">
        <div className="login-marca">
          <img className="logo-login" src="/marca/jucumari.svg" alt="Logo del Banco de Alimentos de Bolivia: un jucumari abrazando un corazón" width={112} height={112} />
          <div>
            <h1>Banco de Alimentos de Bolivia</h1>
            <p>Trazabilidad de cada donación: desde que llega a la bodega hasta que alimenta a una familia.</p>
          </div>
        </div>
        <AnimacionBanco />
        <div className="franja-bolivia" aria-hidden>
          <span />
          <span />
          <span />
        </div>
      </section>

      <div className="login-derecha">
        <form className="login-form" onSubmit={enviar} noValidate>
          <div>
            <h2>Iniciar sesión</h2>
            <p className="ayuda">Entra con la cuenta que te dio el Banco de Alimentos.</p>
          </div>

          <label className={`campo ${tocado.email && errores.email ? 'con-error' : ''}`}>
            <span className="campo-etiqueta">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTocado((t) => ({ ...t, email: true }))}
              autoComplete="username"
              placeholder="nombre@bab.bo"
              aria-invalid={Boolean(tocado.email && errores.email)}
            />
            {tocado.email && errores.email ? <span className="error-campo">{errores.email}</span> : null}
          </label>

          <label className={`campo ${tocado.password && errores.password ? 'con-error' : ''}`}>
            <span className="campo-etiqueta">Contraseña</span>
            <div className="input-con-boton">
              <input
                type={verClave ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTocado((t) => ({ ...t, password: true }))}
                autoComplete="current-password"
                aria-invalid={Boolean(tocado.password && errores.password)}
              />
              <button type="button" className="boton-texto" onClick={() => setVerClave((v) => !v)}>
                {verClave ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            {tocado.password && errores.password ? <span className="error-campo">{errores.password}</span> : null}
          </label>

          {inactividad && !error ? (
            <div className="aviso-info" role="status">
              Cerramos tu sesión por 30 minutos sin actividad. Vuelve a entrar.
            </div>
          ) : null}
          {error ? (
            <div className="error" role="alert">
              {error}
            </div>
          ) : null}

          <button className="boton ancho" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
          <p className="ayuda centrado">
            ¿Eres donante o una organización? <Link href="/registro">Crea tu cuenta</Link>
          </p>
          <p className="ayuda centrado">
            <Link href="/privacidad">Aviso de privacidad</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

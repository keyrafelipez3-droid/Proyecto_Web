'use client';

import { ClaveConOjo } from '@/components/ui/ClaveConOjo';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { useSesion } from '@/lib/sesion';
import { Login3D } from '@/components/viaje/Login3D';
import { esEmail } from '@/lib/validacion';

export default function LoginPage() {
  const { entrar } = useSesion();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tocado, setTocado] = useState({ email: false, password: false });
  const [error, setError] = useState('');
  const [inactividad] = useState(() => typeof window !== 'undefined' && window.location.search.includes('motivo=inactividad'));
  const [enviando, setEnviando] = useState(false);
  const [pideCodigo, setPideCodigo] = useState(false);
  const [codigo, setCodigo] = useState('');

  const errores = {
    email: !email.trim() ? 'Escribe tu email' : !esEmail(email) ? 'El email no tiene un formato válido (ejemplo: nombre@bab.bo)' : '',
    password: !password ? 'Escribe tu contraseña' : '',
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setTocado({ email: true, password: true });
    setError('');
    if (errores.email || errores.password) return;
    if (pideCodigo && !/^\d{6}$/.test(codigo)) {
      setError('Escribe los 6 números que muestra tu aplicación de verificación');
      return;
    }
    setEnviando(true);
    try {
      const r = await entrar(email.trim(), password, pideCodigo ? codigo : undefined);
      if (r.requiereCodigo) {
        setPideCodigo(true);
        return;
      }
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
        <Login3D />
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
            <ClaveConOjo
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => setTocado((t) => ({ ...t, password: true }))}
              autoComplete="current-password"
              aria-invalid={Boolean(tocado.password && errores.password)}
            />
            {tocado.password && errores.password ? <span className="error-campo">{errores.password}</span> : null}
          </label>

          {pideCodigo ? (
            <label className="campo">
              <span className="campo-etiqueta">Código de verificación</span>
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                autoFocus
              />
              <span className="ayuda">Tu cuenta tiene verificación en dos pasos: abre la aplicación (Google Authenticator, Microsoft Authenticator…) y escribe el código del Banco de Alimentos.</span>
            </label>
          ) : null}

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
            {enviando ? 'Entrando…' : pideCodigo ? 'Verificar y entrar' : 'Entrar'}
          </button>
          <p className="ayuda centrado">
            <Link href="/olvide">¿Olvidaste tu contraseña?</Link>
          </p>
          <p className="ayuda centrado">
            ¿Eres donante o una organización? <Link href="/registro">Crea tu cuenta</Link>
          </p>
          <p className="ayuda centrado">
            <Link href="/terminos">Términos y condiciones</Link> · <Link href="/privacidad">Aviso de privacidad</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

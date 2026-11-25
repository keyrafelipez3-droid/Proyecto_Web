'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useSesion } from '@/lib/sesion';

export default function LoginPage() {
  const { entrar } = useSesion();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await entrar(email, password);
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
        <span className="marca-logo grande" aria-hidden>
          BA
        </span>
        <h1>Banco de Alimentos de Bolivia</h1>
        <p>Trazabilidad de cada donación: desde que llega a la bodega hasta que alimenta a una familia.</p>
      </section>
      <form className="login-form" onSubmit={enviar}>
        <h2>Iniciar sesión</h2>
        <label className="campo">
          <span className="campo-etiqueta">Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
        </label>
        <label className="campo">
          <span className="campo-etiqueta">Contraseña</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </label>
        {error ? <div className="error">{error}</div> : null}
        <button className="boton ancho" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
        <p className="ayuda">Usuarios de prueba: ver README (se crean con npm run seed).</p>
      </form>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { esEmail } from '@/lib/validacion';

export default function OlvidePage() {
  const [email, setEmail] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!esEmail(email)) return setError('Escribe un email válido (ejemplo: nombre@bab.bo)');
    setEnviando(true);
    try {
      const r = await api<{ mensaje: string }>('/auth/olvide', { method: 'POST', body: { email: email.trim() } });
      setMensaje(r.mensaje);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="login login-solo">
      <div className="login-derecha">
        <form className="login-form" onSubmit={enviar} noValidate>
          <div>
            <img src="/marca/jucumari-icono.svg" alt="" width={56} height={56} />
            <h2>¿Olvidaste tu contraseña?</h2>
            <p className="ayuda">Escribe el email de tu cuenta. Te enviaremos un enlace para poner una contraseña nueva. El enlace dura 30 minutos y sirve una sola vez.</p>
          </div>
          {mensaje ? (
            <div className="aviso" role="status">
              {mensaje}
            </div>
          ) : (
            <>
              <label className="campo">
                <span className="campo-etiqueta">Email</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" placeholder="nombre@bab.bo" />
              </label>
              {error ? (
                <div className="error" role="alert">
                  {error}
                </div>
              ) : null}
              <button className="boton ancho" disabled={enviando}>
                {enviando ? 'Enviando…' : 'Enviar enlace'}
              </button>
            </>
          )}
          <p className="ayuda centrado">
            Si no te llega el correo, pide el enlace a la coordinación del Banco: el administrador puede generarlo desde Usuarios.
          </p>
          <p className="ayuda centrado">
            <Link href="/login">Volver a iniciar sesión</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

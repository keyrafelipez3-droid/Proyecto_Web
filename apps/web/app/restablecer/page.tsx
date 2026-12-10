'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { ClaveConOjo } from '@/components/ui/ClaveConOjo';

const claveSegura = (c: string) => c.length >= 8 && /[A-Za-z]/.test(c) && /\d/.test(c);

export default function RestablecerPage() {
  const [token, setToken] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get('token') ?? '');
  }, []);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!claveSegura(nueva)) return setError('La contraseña debe tener al menos 8 caracteres, con letras y números');
    if (nueva !== repetir) return setError('Las dos contraseñas no son iguales');
    setEnviando(true);
    try {
      const r = await api<{ mensaje: string }>('/auth/restablecer', { method: 'POST', body: { token, nueva } });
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
            <h2>Nueva contraseña</h2>
            <p className="ayuda">Al menos 8 caracteres, con letras y números.</p>
          </div>
          {!token ? (
            <div className="error">Este enlace no trae el código. Ábrelo desde el correo o pide uno nuevo.</div>
          ) : mensaje ? (
            <>
              <div className="aviso" role="status">
                {mensaje}
              </div>
              <Link className="boton ancho" href="/login">
                Iniciar sesión
              </Link>
            </>
          ) : (
            <>
              <label className="campo">
                <span className="campo-etiqueta">Contraseña nueva</span>
                <ClaveConOjo value={nueva} onChange={(e) => setNueva(e.target.value)} autoComplete="new-password" />
              </label>
              <label className="campo">
                <span className="campo-etiqueta">Repite la contraseña</span>
                <ClaveConOjo value={repetir} onChange={(e) => setRepetir(e.target.value)} autoComplete="new-password" />
              </label>
              {error ? (
                <div className="error" role="alert">
                  {error}
                </div>
              ) : null}
              <button className="boton ancho" disabled={enviando}>
                {enviando ? 'Guardando…' : 'Guardar contraseña'}
              </button>
            </>
          )}
          <p className="ayuda centrado">
            <Link href="/olvide">Pedir otro enlace</Link> · <Link href="/login">Iniciar sesión</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

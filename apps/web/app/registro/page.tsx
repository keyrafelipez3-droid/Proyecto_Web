'use client';

import { ClaveConOjo } from '@/components/ui/ClaveConOjo';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { claveSegura, esEmail } from '@/lib/validacion';

export default function RegistroPage() {
  const [v, setV] = useState({ nombre: '', email: '', password: '', repetir: '', rol: '', acepta: false });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [listo, setListo] = useState('');
  const [enviando, setEnviando] = useState(false);
  const set = (k: keyof typeof v, valor: string | boolean) => {
    setV((x) => ({ ...x, [k]: valor }));
    setErrores((e) => ({ ...e, [k]: '' }));
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const errs: Record<string, string> = {};
    if (!v.rol) errs.rol = 'Elige si eres donante u organización';
    if (v.nombre.trim().length < 3) errs.nombre = 'Escribe tu nombre o el de tu institución';
    if (!esEmail(v.email)) errs.email = 'El email no tiene un formato válido';
    const regla = claveSegura(v.password);
    if (regla) errs.password = regla;
    if (v.password !== v.repetir) errs.repetir = 'Las contraseñas no coinciden';
    if (!v.acepta) errs.acepta = 'Debes aceptar los términos y condiciones y el aviso de privacidad';
    setErrores(Object.fromEntries(Object.entries(errs).filter(([, m]) => m)));
    if (Object.values(errs).some(Boolean)) return;
    setEnviando(true);
    try {
      const r = await api<{ mensaje: string }>('/auth/registro', {
        method: 'POST',
        body: { nombre: v.nombre.trim(), email: v.email.trim(), password: v.password, rol: v.rol, aceptaPrivacidad: true, aceptaTerminos: true },
      });
      setListo(r.mensaje);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const err = (k: string) => (errores[k] ? <span className="error-campo">{errores[k]}</span> : null);

  return (
    <div className="publica">
      <form className="login-form publica-form" onSubmit={enviar} noValidate>
        <img src="/marca/jucumari.svg" alt="" width={72} height={72} className="publica-logo" />
        <h1>Crear una cuenta</h1>
        <p className="ayuda">Para donantes y organizaciones (hogares, comedores, asilos). El Banco revisará tu cuenta antes de activarla.</p>
        {listo ? (
          <>
            <div className="aviso-ok" role="status">
              {listo}
            </div>
            <Link href="/login" className="boton ancho">
              Ir a iniciar sesión
            </Link>
          </>
        ) : (
          <>
            <fieldset className={`campo ${errores.rol ? 'con-error' : ''}`}>
              <legend className="campo-etiqueta">Soy</legend>
              <div className="opciones-rol">
                {[
                  ['donante', 'Donante', 'Empresa, institución o persona que dona'],
                  ['organizacion', 'Organización', 'Recibo alimentos para las personas que atiendo'],
                ].map(([valor, titulo, detalle]) => (
                  <label key={valor} className={`opcion-rol ${v.rol === valor ? 'activa' : ''}`}>
                    <input type="radio" name="rol" value={valor} checked={v.rol === valor} onChange={() => set('rol', valor)} />
                    <strong>{titulo}</strong>
                    <span>{detalle}</span>
                  </label>
                ))}
              </div>
              {err('rol')}
            </fieldset>
            <label className={`campo ${errores.nombre ? 'con-error' : ''}`}>
              <span className="campo-etiqueta">Nombre o institución</span>
              <input value={v.nombre} onChange={(e) => set('nombre', e.target.value)} autoComplete="organization" />
              {err('nombre')}
            </label>
            <label className={`campo ${errores.email ? 'con-error' : ''}`}>
              <span className="campo-etiqueta">Email</span>
              <input type="email" value={v.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" />
              {err('email')}
            </label>
            <label className={`campo ${errores.password ? 'con-error' : ''}`}>
              <span className="campo-etiqueta">Contraseña</span>
              <ClaveConOjo value={v.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" aria-invalid={Boolean(errores.password)} />
              {errores.password ? err('password') : <span className="ayuda">Mínimo 8 caracteres, con letras y números.</span>}
            </label>
            <label className={`campo ${errores.repetir ? 'con-error' : ''}`}>
              <span className="campo-etiqueta">Repite la contraseña</span>
              <ClaveConOjo value={v.repetir} onChange={(e) => set('repetir', e.target.value)} autoComplete="new-password" aria-invalid={Boolean(errores.repetir)} />
              {err('repetir')}
            </label>
            <label className={`campo campo-checkbox consentimiento ${errores.acepta ? 'con-error' : ''}`}>
              <input type="checkbox" checked={v.acepta} onChange={(e) => set('acepta', e.target.checked)} />
              <span>
                Leí y acepto los{' '}
                <Link href="/terminos" target="_blank">
                  términos y condiciones
                </Link>{' '}
                y el{' '}
                <Link href="/privacidad" target="_blank">
                  aviso de privacidad
                </Link>
                .
              </span>
            </label>
            {err('acepta')}
            {error ? (
              <div className="error" role="alert">
                {error}
              </div>
            ) : null}
            <button className="boton ancho" disabled={enviando}>
              {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
            </button>
            <p className="ayuda centrado">
              ¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link>
            </p>
          </>
        )}
      </form>
    </div>
  );
}

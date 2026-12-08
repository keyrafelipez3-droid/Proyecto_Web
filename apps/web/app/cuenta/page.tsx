'use client';

import { ClaveConOjo } from '@/components/ui/ClaveConOjo';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { etiqueta } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';
import { claveSegura } from '@/lib/validacion';
import { descargarContrato, type FirmaContrato } from '@/lib/contratoPdf';
import { MiCertificado } from '@/components/MiCertificado';
import { DosPasos } from '@/components/seguridad/DosPasos';

export default function CuentaPage() {
  const { usuario } = useSesion();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetir, setRepetir] = useState('');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [bajando, setBajando] = useState(false);
  const [errorContrato, setErrorContrato] = useState('');

  const bajarContrato = async () => {
    setBajando(true);
    setErrorContrato('');
    try {
      await descargarContrato(await api<FirmaContrato>('/auth/mi-firma'));
    } catch (e) {
      setErrorContrato((e as Error).message);
    } finally {
      setBajando(false);
    }
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setMensaje('');
    setError('');
    const errs: Record<string, string> = {};
    if (!actual) errs.actual = 'Escribe tu contraseña actual';
    const regla = claveSegura(nueva);
    if (regla) errs.nueva = regla;
    if (nueva !== repetir) errs.repetir = 'Las dos contraseñas nuevas no coinciden';
    setErrores(errs);
    if (Object.keys(errs).length) return;
    setGuardando(true);
    try {
      await api('/auth/cambiar-clave', { method: 'PATCH', body: { actual, nueva } });
      setMensaje('Tu contraseña se cambió correctamente.');
      setActual('');
      setNueva('');
      setRepetir('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGuardando(false);
    }
  };

  const campo = (id: string, etiq: string, valor: string, set: (v: string) => void, auto: string) => (
    <label className={`campo ${errores[id] ? 'con-error' : ''}`}>
      <span className="campo-etiqueta">{etiq}</span>
      <ClaveConOjo value={valor} onChange={(e) => set(e.target.value)} autoComplete={auto} aria-invalid={Boolean(errores[id])} />
      {errores[id] ? <span className="error-campo">{errores[id]}</span> : null}
    </label>
  );

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>Mi cuenta</h1>
          <p className="descripcion">Tus datos de acceso al sistema.</p>
        </div>
      </header>
      <div className="dos-columnas">
        <section className="panel">
          <h2>Datos</h2>
          <dl className="comprobante-datos">
            <div>
              <dt>Nombre</dt>
              <dd>{usuario?.nombre}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{usuario?.email}</dd>
            </div>
            <div>
              <dt>Rol</dt>
              <dd>{etiqueta(usuario?.rol)}</dd>
            </div>
          </dl>
          <p className="ayuda">
            Para corregir tu nombre o email, o pedir que se eliminen tus datos, escribe al Banco de Alimentos. Lee el{' '}
            <Link href="/privacidad">aviso de privacidad</Link>.
          </p>
          <h2>Mi contrato firmado</h2>
          <p className="ayuda">
            Descarga tu copia de los <Link href="/terminos">términos y condiciones</Link> con tu firma y el registro de cuándo los aceptaste.
          </p>
          {errorContrato ? <div className="error" role="alert">{errorContrato}</div> : null}
          <button type="button" className="boton secundario" onClick={bajarContrato} disabled={bajando}>
            {bajando ? 'Preparando…' : 'Descargar contrato (PDF)'}
          </button>
        </section>
        <form className="panel" onSubmit={enviar} noValidate>
          <h2>Cambiar contraseña</h2>
          <div className="formulario una-columna">
            {campo('actual', 'Contraseña actual', actual, setActual, 'current-password')}
            {campo('nueva', 'Nueva contraseña', nueva, setNueva, 'new-password')}
            {campo('repetir', 'Repite la nueva contraseña', repetir, setRepetir, 'new-password')}
          </div>
          <p className="ayuda">Mínimo 8 caracteres, con letras y números.</p>
          {mensaje ? <div className="aviso-ok" role="status">{mensaje}</div> : null}
          {error ? <div className="error" role="alert">{error}</div> : null}
          <button className="boton" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Cambiar contraseña'}
          </button>
        </form>
      </div>
      {['donante', 'voluntario', 'coordinador'].includes(usuario?.rol ?? '') ? <MiCertificado /> : null}
      <DosPasos />
    </div>
  );
}

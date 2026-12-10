'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { api, sesion } from '@/lib/api';

/** Activa o desactiva la verificación en dos pasos (TOTP, RFC 6238) con Google/Microsoft Authenticator. */
export function DosPasos() {
  const [activo, setActivo] = useState<boolean | null>(null);
  const [alta, setAlta] = useState<{ secreto: string; uri: string } | null>(null);
  const [qr, setQr] = useState('');
  const [codigo, setCodigo] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api<{ dosPasos?: boolean }>('/auth/perfil')
      .then((p) => setActivo(Boolean(p.dosPasos)))
      .catch(() => setActivo(false));
  }, []);

  useEffect(() => {
    if (alta) QRCode.toDataURL(alta.uri, { margin: 1, width: 400 }).then(setQr).catch(() => setQr(''));
  }, [alta]);

  const guardarEnSesion = (valor: boolean) => {
    const t = sesion.token();
    const u = sesion.usuario();
    if (t && u) sesion.guardar(t, { ...u, dosPasos: valor });
  };

  const ejecutar = async (fn: () => Promise<void>) => {
    setError('');
    setMensaje('');
    setEnviando(true);
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const iniciar = () =>
    ejecutar(async () => {
      setAlta(await api<{ secreto: string; uri: string }>('/auth/dos-pasos/iniciar', { method: 'POST' }));
      setCodigo('');
    });

  const activar = () =>
    ejecutar(async () => {
      const r = await api<{ mensaje: string }>('/auth/dos-pasos/activar', { method: 'POST', body: { codigo } });
      setMensaje(r.mensaje);
      setActivo(true);
      setAlta(null);
      setCodigo('');
      guardarEnSesion(true);
    });

  const desactivar = () =>
    ejecutar(async () => {
      const r = await api<{ mensaje: string }>('/auth/dos-pasos/desactivar', { method: 'POST', body: { codigo } });
      setMensaje(r.mensaje);
      setActivo(false);
      setCodigo('');
      guardarEnSesion(false);
    });

  const campoCodigo = (
    <label className="campo">
      <span className="campo-etiqueta">Código de 6 dígitos de la aplicación</span>
      <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} placeholder="123456" />
    </label>
  );

  return (
    <section className="panel separado">
      <h2>Verificación en dos pasos</h2>
      <p className="ayuda">
        Además de la contraseña, al entrar se pide un código que cambia cada 30 segundos en tu teléfono (Google Authenticator, Microsoft Authenticator o similar). Recomendado para
        administradores y coordinadores: protege los datos de donantes y beneficiarios aunque alguien sepa tu contraseña.
      </p>
      {activo === null ? <p className="ayuda">Cargando…</p> : null}
      {activo === true ? (
        <>
          <div className="aviso-ok">Activa en tu cuenta.</div>
          <p className="ayuda">Para desactivarla escribe un código actual de la aplicación. Si perdiste el teléfono, pide al administrador que la quite.</p>
          <div className="formulario una-columna">{campoCodigo}</div>
          <button className="boton secundario" disabled={enviando || codigo.length !== 6} onClick={desactivar}>
            Desactivar
          </button>
        </>
      ) : null}
      {activo === false && !alta ? (
        <button className="boton" disabled={enviando} onClick={iniciar}>
          Activar verificación en dos pasos
        </button>
      ) : null}
      {activo === false && alta ? (
        <>
          <ol className="lista-chequeo">
            <li>1. Abre la aplicación de verificación en tu teléfono y elige “Escanear código QR”.</li>
            <li>2. Escanea este código (o escribe la clave a mano).</li>
            <li>3. Escribe el código de 6 dígitos que aparece y pulsa “Confirmar”.</li>
          </ol>
          {qr ? <img className="qr-2fa" src={qr} alt="Código QR para la aplicación de verificación" /> : null}
          <p className="ayuda">
            Clave para escribir a mano: <code>{alta.secreto.replace(/(.{4})/g, '$1 ').trim()}</code>
          </p>
          <div className="formulario una-columna">{campoCodigo}</div>
          <div className="fila-acciones">
            <button className="boton" disabled={enviando || codigo.length !== 6} onClick={activar}>
              Confirmar
            </button>
            <button className="boton secundario" onClick={() => setAlta(null)}>
              Cancelar
            </button>
          </div>
        </>
      ) : null}
      {mensaje ? <div className="aviso-ok" role="status">{mensaje}</div> : null}
      {error ? <div className="error" role="alert">{error}</div> : null}
    </section>
  );
}

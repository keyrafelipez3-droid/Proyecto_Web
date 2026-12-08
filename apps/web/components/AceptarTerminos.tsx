'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useSesion } from '@/lib/sesion';
import { TextoTerminos } from '@/components/TextoTerminos';
import { PanelFirma } from '@/components/PanelFirma';
import { FECHA_TERMINOS, VERSION_TERMINOS } from '@/lib/terminos';

/** Pantalla que aparece al entrar mientras la persona no aceptó la versión vigente de los términos. */
export function AceptarTerminos() {
  const { usuario, salir, terminosAceptados } = useSesion();
  const [acepta, setAcepta] = useState(false);
  const [nombreFirma, setNombreFirma] = useState(usuario?.rol === 'organizacion' || usuario?.rol === 'donante' ? '' : (usuario?.nombre ?? ''));
  const [documento, setDocumento] = useState('');
  const [firma, setFirma] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const aceptar = async () => {
    if (!acepta) {
      setError('Marca la casilla para confirmar que leíste y aceptas los términos');
      return;
    }
    if (nombreFirma.trim().length < 5) {
      setError('Escribe tu nombre completo, tal como firmas');
      return;
    }
    if (!firma) {
      setError('Dibuja tu firma en el recuadro');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await api('/auth/aceptar-terminos', { method: 'PATCH', body: { version: VERSION_TERMINOS, nombreFirma: nombreFirma.trim(), documento: documento.trim() || undefined, firma } });
      terminosAceptados();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="publica">
      <section className="publica-contenido aceptar-terminos" aria-labelledby="titulo-terminos">
        <h1 id="titulo-terminos">Términos y condiciones</h1>
        <p className="ayuda">
          Hola, {usuario?.nombre}. Antes de continuar, lee y acepta los términos vigentes desde el {FECHA_TERMINOS}. Aquí ves las
          reglas generales y las de tu rol; el texto completo está en <Link href="/terminos" target="_blank">Términos y condiciones</Link>{' '}
          y el tratamiento de tus datos en el <Link href="/privacidad" target="_blank">Aviso de privacidad</Link>.
        </p>
        <div className="terminos-caja" tabIndex={0} aria-label="Texto de los términos y condiciones">
          <TextoTerminos rol={usuario?.rol} />
        </div>
        <label className="campo campo-checkbox consentimiento">
          <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
          <span>Leí y acepto los Términos y condiciones y el Aviso de privacidad.</span>
        </label>
        <fieldset className="terminos-firma">
          <legend>Tu firma</legend>
          <p className="ayuda">
            Queda como constancia de que aceptaste esta versión. Solo la ve la administración del Banco.
          </p>
          <div className="terminos-firma-datos">
            <label className="campo">
              <span className="campo-etiqueta">Nombre completo de quien firma</span>
              <input value={nombreFirma} onChange={(e) => setNombreFirma(e.target.value)} autoComplete="name" maxLength={120} />
            </label>
            <label className="campo">
              <span className="campo-etiqueta">Carnet de identidad (opcional)</span>
              <input value={documento} onChange={(e) => setDocumento(e.target.value)} inputMode="text" maxLength={20} placeholder="Ej. 1234567 CB" />
            </label>
          </div>
          <PanelFirma alCambiar={setFirma} />
        </fieldset>
        {error ? (
          <div className="error" role="alert">
            {error}
          </div>
        ) : null}
        <div className="terminos-acciones">
          <button className="boton secundario" type="button" onClick={() => { salir(); window.location.href = '/login'; }}>
            No acepto, salir
          </button>
          <button className="boton" type="button" onClick={aceptar} disabled={enviando}>
            {enviando ? 'Guardando…' : 'Firmo y acepto'}
          </button>
        </div>
      </section>
    </div>
  );
}

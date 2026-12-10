'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { api } from '@/lib/api';
import { descargarCertificado, logros, type Certificado } from '@/lib/certificadoPdf';

interface Vista {
  tipo: 'donante' | 'voluntario';
  nombre: string;
  datos: Certificado['datos'];
  desde?: string | null;
  puedeEmitir: boolean;
  reconocimientoPublico: boolean;
}

/* En «Mi cuenta»: el certificado de reconocimiento y el permiso para aparecer en la página pública. */
export function MiCertificado() {
  const [vista, setVista] = useState<Vista | null>(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [trabajando, setTrabajando] = useState(false);

  useEffect(() => {
    api<Vista>('/certificados/mio')
      .then(setVista)
      .catch((e) => setError((e as Error).message));
  }, []);

  const bajar = async () => {
    setTrabajando(true);
    setError('');
    try {
      await descargarCertificado(await api<Certificado>('/certificados/mio', { method: 'POST' }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setTrabajando(false);
    }
  };

  const cambiar = async (publico: boolean) => {
    setTrabajando(true);
    setError('');
    try {
      await api('/certificados/reconocimiento', { method: 'PATCH', body: { publico } });
      setVista((v) => (v ? { ...v, reconocimientoPublico: publico } : v));
      setAviso(publico ? 'Listo: ya apareces en la página de quienes ayudan.' : 'Listo: ya no apareces en la página pública.');
      setTimeout(() => setAviso(''), 4000);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setTrabajando(false);
    }
  };

  if (!vista && !error) return null;

  return (
    <section className="panel mi-certificado">
      <h2>
        <Award aria-hidden size={22} /> Certificado de reconocimiento
      </h2>
      {vista ? (
        <>
          <p className="ayuda">
            {vista.puedeEmitir
              ? 'Gracias por ayudar. Descarga tu certificado con lo que aportaste hasta hoy. Tiene un código para que cualquiera pueda comprobarlo.'
              : vista.tipo === 'donante'
                ? 'Tu certificado se habilita cuando el Banco recibe tu primera donación.'
                : 'Tu certificado se habilita con tu primera entrega o registro en el sistema.'}
          </p>
          {vista.puedeEmitir ? (
            <ul className="mi-certificado-logros">
              {logros({ ...vista, codigo: '', emitido: new Date().toISOString() }).map((l) => (
                <li key={l.texto}>
                  <strong>{l.cifra}</strong> {l.texto}
                </li>
              ))}
            </ul>
          ) : null}
          <button type="button" className="boton" onClick={bajar} disabled={!vista.puedeEmitir || trabajando}>
            {trabajando ? 'Preparando…' : 'Descargar mi certificado (PDF)'}
          </button>
          <label className="campo campo-checkbox mi-certificado-publico">
            <input type="checkbox" checked={vista.reconocimientoPublico} disabled={trabajando} onChange={(e) => cambiar(e.target.checked)} />
            <span>
              Quiero aparecer en la página pública <Link href="/reconocimientos" target="_blank">Quienes ayudan</Link>, con mi nombre y lo que
              aporté. No se muestran mis datos de contacto ni montos de dinero. Puedo quitarlo cuando quiera.
            </span>
          </label>
          {aviso ? <div className="aviso-ok" role="status">{aviso}</div> : null}
        </>
      ) : null}
      {error ? <div className="error" role="alert">{error}</div> : null}
    </section>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Download, Eye, X } from 'lucide-react';
import { descargarContrato } from '@/lib/contratoPdf';
import { CrudPage } from '@/components/ui/CrudPage';
import { api } from '@/lib/api';
import { etiqueta, fechaHora } from '@/lib/formato';
import { VERSION_TERMINOS } from '@/lib/terminos';

interface Firma {
  _id: string;
  nombreCuenta: string;
  email: string;
  rol: string;
  nombreFirma: string;
  documento?: string;
  firma?: string;
  version: string;
  ip?: string;
  dispositivo?: string;
  fecha: string;
  codigo?: string;
}

interface Resumen {
  cuentasActivas: number;
  firmaronVigente: number;
}

/* Navegador y sistema, en pocas palabras, a partir del user-agent */
function dispositivo(ua?: string) {
  if (!ua) return '—';
  const so = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iPhone/iPad' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : '';
  const nav = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : /okhttp|Expo|ReactNative|CFNetwork/i.test(ua) ? 'App móvil' : '';
  return [nav, so].filter(Boolean).join(' · ') || 'Otro';
}

export default function FirmasPage() {
  const [viendo, setViendo] = useState<Firma | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [resumen, setResumen] = useState<Resumen | null>(null);

  useEffect(() => {
    api<{ resumen: Resumen }>('/auth/firmas?limit=1')
      .then((r) => setResumen(r.resumen))
      .catch(() => setResumen(null));
  }, []);

  useEffect(() => {
    if (!viendo) return;
    const cerrar = (e: KeyboardEvent) => e.key === 'Escape' && setViendo(null);
    window.addEventListener('keydown', cerrar);
    return () => window.removeEventListener('keydown', cerrar);
  }, [viendo]);

  const ver = async (id: string) => {
    setCargando(true);
    setError('');
    try {
      setViendo(await api<Firma>(`/auth/firmas/${id}`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  };

  const bajar = async (id: string) => {
    setCargando(true);
    setError('');
    try {
      await descargarContrato(await api<Firma>(`/auth/firmas/${id}`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <>
      <CrudPage
        titulo="Firmas de términos"
        descripcion="Cada vez que alguien firma y acepta los términos queda aquí: quién, con qué nombre y carnet, qué versión, cuándo y desde dónde. No se edita ni se borra."
        endpoint="/auth/firmas"
        singular="firma"
        puedeCrear={false}
        puedeEditar={false}
        puedeDesactivar={false}
        filtro={{ clave: 'rol', opciones: ['administrador', 'coordinador', 'voluntario', 'donante', 'organizacion'] }}
        encabezado={() =>
          resumen ? (
            <div className="firmas-resumen">
              <div className="panel">
                <strong>{resumen.firmaronVigente}</strong>
                <span>de {resumen.cuentasActivas} cuentas activas firmaron la versión vigente ({VERSION_TERMINOS})</span>
              </div>
              <div className="panel">
                <strong>{Math.max(0, resumen.cuentasActivas - resumen.firmaronVigente)}</strong>
                <span>cuentas activas todavía no firmaron: se les pedirá al entrar</span>
              </div>
            </div>
          ) : null
        }
        columnas={[
          { clave: 'fecha', titulo: 'Fecha', ordenable: false, render: (r) => fechaHora(r.fecha) },
          {
            clave: 'nombreFirma',
            titulo: 'Firmó',
            ordenable: false,
            render: (r) => (
              <span>
                <strong>{r.nombreFirma}</strong>
                {r.documento ? <small className="firmas-sub">CI {r.documento}</small> : null}
              </span>
            ),
          },
          {
            clave: 'nombreCuenta',
            titulo: 'Cuenta',
            ordenable: false,
            render: (r) => (
              <span>
                {r.nombreCuenta}
                <small className="firmas-sub">{r.email}</small>
              </span>
            ),
          },
          { clave: 'rol', titulo: 'Rol', ordenable: false, render: (r) => etiqueta(r.rol) },
          { clave: 'version', titulo: 'Versión', ordenable: false, render: (r) => <code>{r.version}</code> },
          { clave: 'dispositivo', titulo: 'Desde', ordenable: false, render: (r) => `${dispositivo(r.dispositivo)}${r.ip ? ` · ${r.ip}` : ''}` },
        ]}
        acciones={(r) => (
          <>
            <button type="button" className="boton-texto con-icono" onClick={() => ver(r._id)} disabled={cargando}>
              <Eye aria-hidden size={14} /> Ver firma
            </button>
            <button type="button" className="boton-texto con-icono" onClick={() => bajar(r._id)} disabled={cargando}>
              <Download aria-hidden size={14} /> Contrato PDF
            </button>
          </>
        )}

      />
      {error ? <div className="error">{error}</div> : null}
      {viendo ? (
        <div className="modal-fondo" onClick={() => setViendo(null)}>
          <div className="modal firmas-modal" role="dialog" aria-modal="true" aria-labelledby="titulo-firma" onClick={(e) => e.stopPropagation()}>
            <div className="firmas-modal-cabecera">
              <h2 id="titulo-firma">Constancia de aceptación</h2>
              <button type="button" className="boton-texto" onClick={() => setViendo(null)} aria-label="Cerrar" autoFocus>
                <X aria-hidden size={20} />
              </button>
            </div>
            <div className="firmas-hoja">
              {viendo.firma ? <img src={viendo.firma} alt={`Firma de ${viendo.nombreFirma}`} /> : null}
              <span className="firmas-hoja-linea" />
              <strong>{viendo.nombreFirma}</strong>
              {viendo.documento ? <span>CI {viendo.documento}</span> : null}
            </div>
            <dl className="firmas-datos">
              <div><dt>Cuenta</dt><dd>{viendo.nombreCuenta} · {viendo.email}</dd></div>
              <div><dt>Rol</dt><dd>{etiqueta(viendo.rol)}</dd></div>
              <div><dt>Versión aceptada</dt><dd>{viendo.version}</dd></div>
              <div><dt>Fecha y hora</dt><dd>{fechaHora(viendo.fecha)}</dd></div>
              <div><dt>Dirección IP</dt><dd>{viendo.ip ?? '—'}</dd></div>
              <div><dt>Dispositivo</dt><dd title={viendo.dispositivo}>{dispositivo(viendo.dispositivo)}</dd></div>
              {viendo.codigo ? <div><dt>Código de verificación</dt><dd><code>{viendo.codigo}</code></dd></div> : null}
            </dl>
            <div className="modal-botones">
              <button type="button" className="boton secundario" onClick={() => window.print()}>
                Imprimir
              </button>
              <button type="button" className="boton con-icono" onClick={() => descargarContrato(viendo)}>
                <Download aria-hidden size={16} /> Descargar contrato (PDF)
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

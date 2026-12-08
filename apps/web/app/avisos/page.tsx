'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { fechaHora } from '@/lib/formato';

interface Aviso {
  _id: string;
  titulo: string;
  texto: string;
  enlace?: string;
  tipo: 'info' | 'atencion' | 'peligro';
  leido: boolean;
  createdAt: string;
  correoEnviado?: boolean;
}

export default function AvisosPage() {
  const [datos, setDatos] = useState<{ data: Aviso[]; noLeidos: number; correoConfigurado: boolean } | null>(null);
  const [error, setError] = useState('');

  const cargar = useCallback(() => {
    api<typeof datos>('/avisos/mios').then(setDatos).catch((e) => setError(e.message));
  }, []);
  useEffect(cargar, [cargar]);

  const avisarShell = () => window.dispatchEvent(new Event('bab-avisos'));
  const leer = async (id: string) => {
    await api(`/avisos/${id}/leido`, { method: 'PATCH' }).catch(() => undefined);
    cargar();
    avisarShell();
  };
  const leerTodos = async () => {
    await api('/avisos/leer-todos', { method: 'PATCH' }).catch(() => undefined);
    cargar();
    avisarShell();
  };

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>Avisos</h1>
          <p className="descripcion">
            Productos por vencer, retiros, temperaturas fuera de rango, solicitudes nuevas, recojos asignados y recordatorios. Los últimos 50.
            {datos && !datos.correoConfigurado ? ' (El envío por correo todavía no está configurado: por ahora los avisos se ven aquí.)' : ''}
          </p>
        </div>
        {datos?.noLeidos ? (
          <button className="boton secundario" onClick={leerTodos}>
            Marcar todo como leído
          </button>
        ) : null}
      </header>
      {error ? <div className="error">{error}</div> : null}
      {datos?.data.length === 0 ? <p className="vacio">No tienes avisos.</p> : null}
      <ul className="lista-avisos">
        {datos?.data.map((a) => (
          <li key={a._id} className={`${a.tipo} ${a.leido ? 'leido' : ''}`}>
            <strong>{a.titulo}</strong>
            <span>{a.texto}</span>
            <div className="aviso-pie">
              <span>{fechaHora(a.createdAt)}</span>
              {a.enlace ? (
                <Link href={a.enlace} onClick={() => !a.leido && leer(a._id)}>
                  Ver
                </Link>
              ) : null}
              {!a.leido ? (
                <button className="boton-texto" onClick={() => leer(a._id)}>
                  Marcar como leído
                </button>
              ) : (
                <span>Leído</span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { fechaHora } from '@/lib/formato';

export default function TareasPage() {
  const [estado, setEstado] = useState<any>(null);
  const [error, setError] = useState('');
  const [corriendo, setCorriendo] = useState(false);

  const cargar = () => api('/tareas/estado').then(setEstado).catch((e) => setError(e.message));
  useEffect(() => {
    cargar();
  }, []);

  const ejecutar = async () => {
    setCorriendo(true);
    setError('');
    try {
      await api('/tareas/ejecutar', { method: 'POST' });
      await cargar();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCorriendo(false);
    }
  };

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>Tareas automáticas</h1>
          <p className="descripcion">
            Una vez al día el servidor revisa: lotes por vencer, documentos y visitas de organizaciones, informes mensuales pendientes, y borra los datos personales que ya no hace falta
            guardar (carnet y teléfono de quien recibió una entrega después de {estado?.mesesRetencion ?? 24} meses). También avisa por correo si está configurado.
          </p>
        </div>
        <button className="boton" disabled={corriendo} onClick={ejecutar}>
          {corriendo ? 'Ejecutando…' : 'Ejecutar ahora'}
        </button>
      </header>
      {error ? <div className="error">{error}</div> : null}
      {estado ? (
        <section className="panel">
          <p>
            Última ejecución: <strong>{estado.ultimaEjecucion ? fechaHora(estado.ultimaEjecucion) : 'todavía no se ejecutó'}</strong>
          </p>
          {estado.resumen ? (
            <ul>
              {Object.entries(estado.resumen).map(([k, v]) => (
                <li key={k}>
                  {k}: <strong>{String(v)}</strong>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="ayuda">Los respaldos de la base de datos se hacen cada día con GitHub Actions (ver docs/RESPALDOS.md).</p>
        </section>
      ) : null}
    </div>
  );
}

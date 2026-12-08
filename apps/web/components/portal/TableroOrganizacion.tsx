'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { etiqueta, fecha, num } from '@/lib/formato';
import { Estado } from '@/components/ui/Estado';

interface Resumen {
  organizacion: { nombre: string; tipo: string; zona?: string; estado: string; personasAtendidas: number };
  solicitudes: Record<string, number>;
  entregas: number;
  personasBeneficiadas: number;
  ultimaEntrega: string | null;
}

export function TableroOrganizacion() {
  const [r, setR] = useState<Resumen | null>(null);
  const [entregas, setEntregas] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api<Resumen>('/mi/organizacion/resumen').then(setR).catch((e) => setError(e.message));
    api<any[]>('/mi/organizacion/entregas').then(setEntregas).catch(() => undefined);
  }, []);

  if (error) {
    return (
      <div className="pagina">
        <h1>Mi organización</h1>
        <div className="aviso-info">{error}</div>
      </div>
    );
  }

  const enCurso = (r?.solicitudes.pendiente ?? 0) + (r?.solicitudes.aprobada ?? 0) + (r?.solicitudes.parcial ?? 0);

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>{r?.organizacion.nombre ?? 'Mi organización'}</h1>
          <p className="descripcion">
            {r ? `${etiqueta(r.organizacion.tipo)} · ${r.organizacion.zona ?? ''} · ${num(r.organizacion.personasAtendidas)} personas atendidas` : ''}{' '}
            {r ? <Estado valor={r.organizacion.estado} /> : null}
          </p>
        </div>
        <div className="fila-acciones">
          <Link href="/reportes" className="boton secundario">
            Informe del mes
          </Link>
          {r?.organizacion.estado === 'verificada' ? (
            <Link href="/solicitudes" className="boton">
              Pedir alimentos
            </Link>
          ) : null}
        </div>
      </header>
      {r && r.organizacion.estado !== 'verificada' ? (
        <div className="aviso-info">Tu organización todavía no está verificada. Cuando el Banco la verifique podrás pedir alimentos.</div>
      ) : null}
      {r ? (
        <div className="tarjetas">
          <Link href="/solicitudes" className="tarjeta">
            <span className="tarjeta-valor">{num(enCurso)}</span>
            <span className="tarjeta-titulo">Solicitudes en curso</span>
          </Link>
          <div className="tarjeta">
            <span className="tarjeta-valor">{num(r.entregas)}</span>
            <span className="tarjeta-titulo">Entregas recibidas</span>
          </div>
          <div className="tarjeta">
            <span className="tarjeta-valor">{num(r.personasBeneficiadas)}</span>
            <span className="tarjeta-titulo">Personas alcanzadas (suma de entregas)</span>
          </div>
          <div className="tarjeta">
            <span className="tarjeta-valor">{r.ultimaEntrega ? fecha(r.ultimaEntrega) : '—'}</span>
            <span className="tarjeta-titulo">Última entrega</span>
          </div>
        </div>
      ) : null}
      <section className="panel">
        <h2>Entregas recibidas</h2>
        {entregas.length === 0 ? (
          <p className="vacio">Todavía no recibiste entregas.</p>
        ) : (
          <div className="tabla-contenedor">
            <table className="tabla compacta">
              <thead>
                <tr>
                  <th>Comprobante</th>
                  <th>Fecha</th>
                  <th>Productos</th>
                  <th>Recibió</th>
                  <th className="num">Personas</th>
                </tr>
              </thead>
              <tbody>
                {entregas.map((e) => (
                  <tr key={e._id}>
                    <td className="nowrap">{e.codigo}</td>
                    <td>{fecha(e.fecha)}</td>
                    <td>{e.items.map((i: any) => `${i.producto} (${num(i.cantidad)} ${i.unidad})`).join(', ')}</td>
                    <td>{e.recibidoPor}</td>
                    <td className="num">{num(e.personas)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

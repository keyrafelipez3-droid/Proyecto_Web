'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CrudPage } from '@/components/ui/CrudPage';
import { Estado } from '@/components/ui/Estado';
import { api } from '@/lib/api';
import { bs, fecha, ref } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';

function MisConstancias() {
  const [lista, setLista] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api<any[]>('/constancias/mias').then(setLista).catch((e) => setError(e.message));
  }, []);
  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>Mis constancias de donación</h1>
          <p className="descripcion">Respaldo con el valor en bolivianos de lo que donaste, para tu contabilidad (DS 24051, art. 18 inciso f).</p>
        </div>
      </header>
      {error ? <div className="error">{error}</div> : null}
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <th>Número</th>
              <th>Fecha de la donación</th>
              <th>Tipo</th>
              <th className="num">Valor</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {lista?.length === 0 ? (
              <tr>
                <td colSpan={6} className="vacio">
                  Todavía no tienes constancias. Se emiten cuando el banco recibe tu donación.
                </td>
              </tr>
            ) : null}
            {lista?.map((c) => (
              <tr key={c._id} className={c.anulada ? 'inactivo' : undefined}>
                <td>{c.codigo}</td>
                <td>{fecha(c.fechaDonacion)}</td>
                <td>{c.tipo === 'especie' ? 'Alimentos' : 'Dinero'}</td>
                <td className="num">{bs(c.valorTotal)}</td>
                <td>{c.anulada ? <Estado valor="anulada" /> : <Estado valor="vigente" />}</td>
                <td>
                  <Link className="boton-texto fuerte" href={`/constancias/${c._id}`}>
                    Ver e imprimir
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ConstanciasPage() {
  const { usuario } = useSesion();
  if (usuario?.rol === 'donante') return <MisConstancias />;
  return (
    <CrudPage
      titulo="Constancias de donación"
      descripcion="Número correlativo, valor en Bs y firma del responsable. Se emiten desde una donación recibida (botón Constancia) o desde un aporte."
      endpoint="/constancias"
      singular="constancia"
      puedeCrear={false}
      puedeEditar={false}
      puedeDesactivar={false}
      columnas={[
        { clave: 'numero', titulo: 'Número', render: (r) => <Link className="enlace-fuerte" href={`/constancias/${r._id}`}>{r.codigo}</Link> },
        { clave: 'createdAt', titulo: 'Emitida', render: (r) => fecha(r.createdAt) },
        { clave: 'donante.nombre', titulo: 'Donante' },
        { clave: 'donante.nitCi', titulo: 'NIT / CI' },
        { clave: 'tipo', titulo: 'Tipo', render: (r) => (r.tipo === 'especie' ? 'Alimentos' : 'Dinero') },
        { clave: 'valorTotal', titulo: 'Valor', render: (r) => bs(r.valorTotal) },
        { clave: 'anulada', titulo: 'Estado', render: (r) => <Estado valor={r.anulada ? 'anulada' : 'vigente'} /> },
        { clave: 'emitidaPor', titulo: 'Emitió', render: (r) => ref(r.emitidaPor) },
      ]}
      acciones={(r, ctx) => (
        <>
          <Link className="boton-texto" href={`/constancias/${r._id}`}>
            Ver
          </Link>
          {!r.anulada && usuario?.rol === 'administrador' ? (
            <button
              className="boton-texto peligro"
              onClick={() =>
                ctx.abrir({
                  titulo: `Anular la constancia ${r.codigo}`,
                  url: `/constancias/${r._id}/anular`,
                  metodo: 'PATCH',
                  campos: [{ clave: 'motivo', etiqueta: 'Motivo (queda registrado)', tipo: 'textarea', requerido: true }],
                })
              }
            >
              Anular
            </button>
          ) : null}
        </>
      )}
    />
  );
}

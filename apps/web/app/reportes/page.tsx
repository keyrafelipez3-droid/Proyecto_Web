'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, Pagina } from '@/lib/api';
import { num, ref } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';
import { FormularioReporte, mesAnterior } from '@/components/portal/ReporteMensual';

function Tabla({ filas, conOrganizacion }: { filas: any[]; conOrganizacion?: boolean }) {
  return (
    <div className="tabla-contenedor">
      <table className="tabla">
        <thead>
          <tr>
            <th>Mes</th>
            {conOrganizacion ? <th>Organización</th> : null}
            <th className="num">Personas</th>
            <th className="num">Raciones</th>
            <th className="num">Niñez</th>
            <th className="num">Adolescentes</th>
            <th className="num">Adultos mayores</th>
            <th className="num">Mujeres</th>
            <th>Observaciones</th>
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 ? (
            <tr>
              <td colSpan={9} className="vacio">
                Todavía no hay informes.
              </td>
            </tr>
          ) : null}
          {filas.map((r) => (
            <tr key={r._id}>
              <td>{r.mes}</td>
              {conOrganizacion ? <td>{ref(r.organizacionId)}</td> : null}
              <td className="num">{num(r.personas)}</td>
              <td className="num">{r.raciones != null ? num(r.raciones) : '—'}</td>
              <td className="num">{r.ninos != null ? num(r.ninos) : '—'}</td>
              <td className="num">{r.adolescentes != null ? num(r.adolescentes) : '—'}</td>
              <td className="num">{r.adultosMayores != null ? num(r.adultosMayores) : '—'}</td>
              <td className="num">{r.mujeres != null ? num(r.mujeres) : '—'}</td>
              <td>{r.observaciones || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DeLaOrganizacion() {
  const [filas, setFilas] = useState<any[]>([]);
  const cargar = useCallback(() => {
    api<any[]>('/mi/organizacion/reportes').then(setFilas).catch(() => undefined);
  }, []);
  useEffect(cargar, [cargar]);
  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>Informe mensual</h1>
          <p className="descripcion">Hasta el día 10 de cada mes, informa cuántas personas atendieron el mes anterior. Así el banco sabe a cuánta gente llega la comida, sin contar dos veces.</p>
        </div>
      </header>
      <FormularioReporte alGuardar={cargar} />
      <h2 className="separado">Informes enviados</h2>
      <Tabla filas={filas} />
    </div>
  );
}

function DelEquipo() {
  const [mes, setMes] = useState(mesAnterior());
  const [filas, setFilas] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [cargarPara, setCargarPara] = useState('');
  const cargar = useCallback(() => {
    api<any[]>(`/reportes-mensuales?mes=${mes}`).then(setFilas).catch(() => undefined);
  }, [mes]);
  useEffect(cargar, [cargar]);
  useEffect(() => {
    api<Pagina<any>>('/organizaciones?estado=verificada&limit=100').then((r) => setOrgs(r.data)).catch(() => undefined);
  }, []);
  const informaron = new Set(filas.map((f) => String(f.organizacionId?._id ?? f.organizacionId)));
  const faltan = orgs.filter((o) => !informaron.has(o._id));
  const total = filas.reduce((s, f) => s + Number(f.personas || 0), 0);

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>Reportes mensuales de las organizaciones</h1>
          <p className="descripcion">Personas distintas atendidas por mes (no se suman las entregas: la misma familia puede recibir varias veces). El sistema recuerda el día 5 y el día 10.</p>
        </div>
      </header>
      <div className="barra">
        <label>
          Mes <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} />
        </label>
        <span className="contador">
          {filas.length} de {orgs.length} organizaciones verificadas informaron · {num(total)} personas
        </span>
      </div>
      <Tabla filas={filas} conOrganizacion />
      {faltan.length ? (
        <section className="panel separado">
          <h2>Faltan informar ({faltan.length})</h2>
          <ul>
            {faltan.map((o) => (
              <li key={o._id}>
                {o.nombre} {o.responsable?.telefono ? `· ${o.responsable.nombre ?? ''} ${o.responsable.telefono}` : ''}{' '}
                <button className="boton-texto" onClick={() => setCargarPara(o._id)}>
                  Cargar informe en papel
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {cargarPara ? (
        <div className="separado">
          <p className="ayuda">Cargando el informe de {orgs.find((o) => o._id === cargarPara)?.nombre}:</p>
          <FormularioReporte
            organizacionId={cargarPara}
            alGuardar={() => {
              setCargarPara('');
              cargar();
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

export default function ReportesPage() {
  const { usuario } = useSesion();
  return usuario?.rol === 'organizacion' ? <DeLaOrganizacion /> : <DelEquipo />;
}

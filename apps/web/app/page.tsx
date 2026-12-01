'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { bs, fecha, num, ref } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';
import { iconoDeRuta } from '@/lib/menu';
import { HandCoins, LucideIcon, Scale, Users } from 'lucide-react';

import { TableroDonante } from '@/components/portal/TableroDonante';
import { TableroOrganizacion } from '@/components/portal/TableroOrganizacion';
import { AlertasYCampanas } from '@/components/tablero/AlertasYCampanas';

const ICONOS_TARJETA: Record<string, LucideIcon> = {
  'Kg recibidos': Scale,
  'Personas beneficiadas': Users,
  'Saldo disponible': HandCoins,
};

interface Resumen {
  donantes: number;
  organizacionesVerificadas: number;
  emergenciasActivas: number;
  donaciones: number;
  kgRecibidos: number;
  lotesActivos: number;
  totalAportes: number;
  totalCompras: number;
  saldo: number;
  solicitudesPendientes: number;
  entregas: number;
  personasBeneficiadas: number;
}

export default function Inicio() {
  const { usuario } = useSesion();
  if (usuario?.rol === 'donante') return <TableroDonante />;
  if (usuario?.rol === 'organizacion') return <TableroOrganizacion />;
  return <Tablero />;
}

function Tablero() {
  const { usuario } = useSesion();
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [stock, setStock] = useState<any[]>([]);
  const [porVencer, setPorVencer] = useState<any[]>([]);
  const [convenios, setConvenios] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [tendencia, setTendencia] = useState<{ mes: string; kgRecibidos: number; personasBeneficiadas: number }[]>([]);
  const gestion = usuario?.rol === 'administrador' || usuario?.rol === 'coordinador';

  useEffect(() => {
    api<Resumen>('/informes/resumen').then(setResumen).catch((e) => setError(e.message));
    api<any[]>('/lotes/stock').then(setStock).catch(() => undefined);
    api<typeof tendencia>('/informes/tendencia').then(setTendencia).catch(() => undefined);
    api<any[]>('/lotes/por-vencer?dias=30').then(setPorVencer).catch(() => undefined);
    if (gestion) api<any[]>('/convenios/por-vencer?dias=60').then(setConvenios).catch(() => undefined);
  }, [gestion]);

  const tarjetas = resumen
    ? [
        { t: 'Kg recibidos', v: num(resumen.kgRecibidos), href: '/donaciones' },
        { t: 'Personas beneficiadas', v: num(resumen.personasBeneficiadas), href: '/entregas' },
        { t: 'Solicitudes por atender', v: num(resumen.solicitudesPendientes), href: '/solicitudes' },
        { t: 'Entregas realizadas', v: num(resumen.entregas), href: '/entregas' },
        { t: 'Donaciones', v: num(resumen.donaciones), href: '/donaciones' },
        { t: 'Lotes con stock', v: num(resumen.lotesActivos), href: '/lotes' },
        { t: 'Donantes activos', v: num(resumen.donantes), href: '/donantes' },
        ...(gestion ? [{ t: 'Saldo disponible', v: bs(resumen.saldo), href: '/aportes' }] : []),
        { t: 'Organizaciones verificadas', v: num(resumen.organizacionesVerificadas), href: '/organizaciones' },
        { t: 'Emergencias activas', v: num(resumen.emergenciasActivas), href: '/emergencias' },
      ]
    : [];

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>Hola, {usuario?.nombre.split(' ')[0]}</h1>
          <p className="descripcion">Resumen del Banco de Alimentos al {new Date().toLocaleDateString('es-BO')}.</p>
        </div>
      </header>
      {error ? <div className="error">{error}</div> : null}
      <AlertasYCampanas />
      <div className="tarjetas">
        {tarjetas.map((c) => {
          const Icono = ICONOS_TARJETA[c.t] ?? iconoDeRuta(c.href);
          return (
            <Link key={c.t} href={c.href} className="tarjeta">
              {Icono ? (
                <span className="tarjeta-icono" aria-hidden>
                  <Icono size={20} />
                </span>
              ) : null}
              <span className="tarjeta-valor">{c.v}</span>
              <span className="tarjeta-titulo">{c.t}</span>
            </Link>
          );
        })}
      </div>

      {tendencia.length > 0 ? <Tendencia datos={tendencia} /> : null}

      <div className="dos-columnas">
        <section className="panel">
          <h2>Stock por producto</h2>
          {stock.length === 0 ? (
            <p className="vacio">Sin stock todavía. Registra y recibe una donación para crear lotes.</p>
          ) : (
            <table className="tabla compacta">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th className="num">Disponible</th>
                  <th className="num">Lotes</th>
                </tr>
              </thead>
              <tbody>
                {stock.map((s) => (
                  <tr key={s.productoId}>
                    <td>{s.nombre}</td>
                    <td className="num">
                      {num(s.disponible)} {s.unidad}
                    </td>
                    <td className="num">{s.lotes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className="panel">
          <h2>Lotes que vencen en 30 días</h2>
          {porVencer.length === 0 ? (
            <p className="vacio">Ningún lote vence en los próximos 30 días.</p>
          ) : (
            <table className="tabla compacta">
              <thead>
                <tr>
                  <th>Lote</th>
                  <th>Producto</th>
                  <th>Vence</th>
                </tr>
              </thead>
              <tbody>
                {porVencer.map((l) => (
                  <tr key={l._id}>
                    <td>{l.codigo}</td>
                    <td>{ref(l.productoId)}</td>
                    <td>{fecha(l.vencimiento)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {gestion ? (
            <>
              <h2 className="separado">Convenios por vencer (60 días)</h2>
              {convenios.length === 0 ? (
                <p className="vacio">Ningún convenio vence pronto.</p>
              ) : (
                <ul className="lista-simple">
                  {convenios.map((c) => (
                    <li key={c._id}>
                      {ref(c.donanteId)} · v{c.version} · vence {fecha(c.vigencia?.hasta)}
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function Tendencia({ datos }: { datos: { mes: string; kgRecibidos: number; personasBeneficiadas: number }[] }) {
  const maxKg = Math.max(1, ...datos.map((d) => d.kgRecibidos));
  const maxPer = Math.max(1, ...datos.map((d) => d.personasBeneficiadas));
  return (
    <section className="panel tendencia" aria-labelledby="titulo-tendencia">
      <h2 id="titulo-tendencia">Últimos 6 meses</h2>
      <div className="leyenda">
        <span className="ley-kg">Kg recibidos</span>
        <span className="ley-per">Personas beneficiadas</span>
      </div>
      <table className="sr-only">
        <caption>Kg recibidos y personas beneficiadas por mes</caption>
        <thead>
          <tr>
            <th>Mes</th>
            <th>Kg recibidos</th>
            <th>Personas beneficiadas</th>
          </tr>
        </thead>
        <tbody>
          {datos.map((d) => (
            <tr key={d.mes}>
              <td>{d.mes}</td>
              <td>{d.kgRecibidos}</td>
              <td>{d.personasBeneficiadas}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="barras" aria-hidden>
        {datos.map((d) => (
          <div key={d.mes} className="barra-mes">
            <div className="barra-par">
              <div className="grafico-barra kg" style={{ height: `${(d.kgRecibidos / maxKg) * 100}%` }} title={`${num(d.kgRecibidos)} kg`}>
                {d.kgRecibidos > 0 ? <span>{num(d.kgRecibidos)}</span> : null}
              </div>
              <div className="grafico-barra per" style={{ height: `${(d.personasBeneficiadas / maxPer) * 100}%` }} title={`${num(d.personasBeneficiadas)} personas`}>
                {d.personasBeneficiadas > 0 ? <span>{num(d.personasBeneficiadas)}</span> : null}
              </div>
            </div>
            <span className="mes">{MESES[Number(d.mes.slice(5, 7)) - 1]}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

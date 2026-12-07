'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { bs, fecha, num, ref } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';

import { TableroDonante } from '@/components/portal/TableroDonante';
import { TableroOrganizacion } from '@/components/portal/TableroOrganizacion';
import { AlertasYCampanas } from '@/components/tablero/AlertasYCampanas';
import { GraficoBarras } from '@/components/graficos/GraficoBarras';
import { NumeroAnimado } from '@/components/ui/NumeroAnimado';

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
  const [tendencia, setTendencia] = useState<Mes[]>([]);
  const gestion = usuario?.rol === 'administrador' || usuario?.rol === 'coordinador';

  useEffect(() => {
    api<Resumen>('/informes/resumen').then(setResumen).catch((e) => setError(e.message));
    api<any[]>('/lotes/stock').then(setStock).catch(() => undefined);
    api<typeof tendencia>('/informes/tendencia').then(setTendencia).catch(() => undefined);
    api<any[]>('/lotes/por-vencer?dias=30').then(setPorVencer).catch(() => undefined);
    if (gestion) api<any[]>('/convenios/por-vencer?dias=60').then(setConvenios).catch(() => undefined);
  }, [gestion]);

  const principales = resumen
    ? [
        { t: 'Kilos recibidos', v: num(resumen.kgRecibidos), href: '/donaciones' },
        { t: 'Personas que recibieron alimento', v: num(resumen.personasBeneficiadas), href: '/entregas' },
        { t: 'Solicitudes por atender', v: num(resumen.solicitudesPendientes), href: '/solicitudes' },
        gestion
          ? { t: 'Saldo para compras', v: bs(resumen.saldo), href: '/aportes' }
          : { t: 'Entregas hechas', v: num(resumen.entregas), href: '/entregas' },
      ]
    : [];
  const otras = resumen
    ? [
        ...(gestion ? [{ t: 'entregas hechas', v: num(resumen.entregas), href: '/entregas' }] : []),
        { t: 'donaciones', v: num(resumen.donaciones), href: '/donaciones' },
        { t: 'lotes con stock', v: num(resumen.lotesActivos), href: '/lotes' },
        { t: 'donantes activos', v: num(resumen.donantes), href: '/donantes' },
        { t: 'organizaciones verificadas', v: num(resumen.organizacionesVerificadas), href: '/organizaciones' },
        { t: 'emergencias activas', v: num(resumen.emergenciasActivas), href: '/emergencias' },
      ]
    : [];
  const hoy = new Date().toLocaleDateString('es-BO', { timeZone: 'America/La_Paz', weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>Hola, {usuario?.nombre.split(' ')[0]}</h1>
          <p className="descripcion">Hoy es {hoy}. Esto es lo que pasa en el Banco de Alimentos.</p>
        </div>
      </header>
      {error ? <div className="error">{error}</div> : null}
      <AlertasYCampanas />
      <Semaforo lotes={porVencer} />

      <div className="dos-columnas">
        <section className="panel" aria-labelledby="cifras">
          <h2 id="cifras">En cifras</h2>
          {resumen ? (
            <>
              <dl className="cifras-mes">
                {principales.map((c) => (
                  <div key={c.t}>
                    <dt>
                      <Link href={c.href}>{c.t}</Link>
                    </dt>
                    <dd>
                      <NumeroAnimado texto={c.v} />
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="cifras-otras">
                {otras.map((c) => (
                  <Link key={c.t} href={c.href}>
                    <strong>{c.v}</strong> {c.t}
                  </Link>
                ))}
              </p>
            </>
          ) : (
            <span className="esqueleto" />
          )}
        </section>
        <section className="panel">
          <h2>Stock por producto</h2>
          {stock.length === 0 ? (
            <p className="vacio">Sin stock todavía. Registra y recibe una donación para crear lotes.</p>
          ) : (
            <div className="tabla-contenedor">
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
            </div>
          )}
        </section>
      </div>

      {tendencia.length > 0 ? <Tendencia datos={tendencia} /> : null}

      {gestion && convenios.length > 0 ? (
        <section className="panel separado">
          <h2>Convenios que vencen en 60 días</h2>
          <ul className="lista-simple">
            {convenios.map((c) => (
              <li key={c._id}>
                {ref(c.donanteId)}, versión {c.version}: vence el {fecha(c.vigencia?.hasta)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

const DIA = 24 * 60 * 60 * 1000;
const fechaBolivia = (d: Date) =>
  d.toLocaleDateString('en-CA', { timeZone: d.getTime() % DIA === 0 ? 'UTC' : 'America/La_Paz' });

/** Días que faltan para el vencimiento, contados en fechas de Bolivia (negativo = ya venció). */
function diasParaVencer(vencimiento: unknown) {
  const v = new Date(String(vencimiento));
  if (Number.isNaN(v.getTime())) return null;
  const hoy = Date.parse(new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' }));
  return Math.round((Date.parse(fechaBolivia(v)) - hoy) / DIA);
}

const textoDias = (d: number) => (d < 0 ? 'vencido' : d === 0 ? 'vence hoy' : d === 1 ? '1 día' : `${d} días`);
const colorDias = (d: number) => (d <= 3 ? 'rojo' : d <= 10 ? 'naranja' : 'verde');

function Semaforo({ lotes }: { lotes: any[] }) {
  const items = lotes
    .map((l) => ({ lote: l, dias: diasParaVencer(l.vencimiento) }))
    .filter((x): x is { lote: any; dias: number } => x.dias !== null);

  // En la pista caben pocos nombres: los más próximos a vencer, en dos filas para no encimarse.
  let ultimaFila1 = -100;
  let ultimaFila2 = -100;
  const enPista = items.slice(0, 8).flatMap(({ lote, dias }) => {
    const pos = Math.min(94, Math.max(6, (Math.min(Math.max(dias, 0), 30) / 30) * 100));
    if (pos - ultimaFila1 >= 15) {
      ultimaFila1 = pos;
      return [{ lote, dias, pos, fila: 1 }];
    }
    if (pos - ultimaFila2 >= 15) {
      ultimaFila2 = pos;
      return [{ lote, dias, pos, fila: 2 }];
    }
    return [];
  });
  const fuera = items.length - enPista.length;

  return (
    <section className="semaforo" aria-labelledby="semaforo-titulo">
      <div className="semaforo-cabecera">
        <h2 id="semaforo-titulo">Semáforo de vencimiento</h2>
        <Link href="/lotes">{items.length === 0 ? 'Ver lotes' : items.length === 1 ? 'Ver el lote' : `Ver los ${items.length} lotes`}</Link>
      </div>
      {items.length === 0 ? (
        <p className="vacio">Ningún lote vence en los próximos 30 días.</p>
      ) : (
        <>
          <div className={`semaforo-pista${enPista.some((x) => x.fila === 2) ? ' con-fila-2' : ''}`}>
            {enPista.map(({ lote, dias, pos, fila }) => (
              <Link
                key={lote._id}
                href={`/lotes/${lote._id}`}
                className={`semaforo-lote${fila === 2 ? ' fila-2' : ''}`}
                style={{ left: `${pos}%` }}
              >
                <strong>
                  {ref(lote.productoId)}, {num(lote.disponible)} {ref(lote.productoId, 'unidad')}
                </strong>
                <span className={`semaforo-dias ${colorDias(dias)}`}>{textoDias(dias)}</span>
              </Link>
            ))}
            <div className="semaforo-franjas" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div className="semaforo-escala" aria-hidden="true">
              <span>Hoy</span>
              <span>1 semana</span>
              <span>2 semanas</span>
              <span>3 semanas</span>
              <span>30 días</span>
            </div>
          </div>
          {fuera > 0 ? <p className="ayuda semaforo-mas">Hay {fuera} lote(s) más en la lista de lotes.</p> : null}
          <ul className="semaforo-lista">
            {items.map(({ lote, dias }) => (
              <li key={lote._id}>
                <Link href={`/lotes/${lote._id}`}>
                  {ref(lote.productoId)} ({lote.codigo}), {num(lote.disponible)} {ref(lote.productoId, 'unidad')}
                </Link>
                <span className={`semaforo-dias ${colorDias(dias)}`}>{textoDias(dias)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

interface Mes {
  mes: string;
  kgRecibidos: number;
  donaciones: number;
  personasBeneficiadas: number;
  entregas: number;
}

const nombreMes = (m: string) => `${MESES[Number(m.slice(5, 7)) - 1]} ${m.slice(2, 4)}`;

function Tendencia({ datos }: { datos: Mes[] }) {
  const totalKg = datos.reduce((s, d) => s + d.kgRecibidos, 0);
  const totalPersonas = datos.reduce((s, d) => s + d.personasBeneficiadas, 0);
  return (
    <div className="dos-columnas graficos">
      <GraficoBarras
        titulo="Kg recibidos por mes"
        resumen={`${num(totalKg)} kg en 6 meses`}
        color="rojo"
        unidad="kg"
        vacio="Aún no se recibieron donaciones en estos meses."
        datos={datos.map((d) => ({ etiqueta: nombreMes(d.mes), valor: d.kgRecibidos, detalle: `${d.donaciones} donación(es) recibida(s)` }))}
      />
      <GraficoBarras
        titulo="Personas beneficiadas por mes"
        resumen={`${num(totalPersonas)} personas en 6 meses`}
        color="verde"
        unidad="personas"
        vacio="Aún no hay entregas en estos meses."
        datos={datos.map((d) => ({ etiqueta: nombreMes(d.mes), valor: d.personasBeneficiadas, detalle: `${d.entregas} entrega(s)` }))}
      />
    </div>
  );
}

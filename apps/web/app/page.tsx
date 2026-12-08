'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { bs, etiqueta, fecha, num, ref } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';

import { TableroDonante } from '@/components/portal/TableroDonante';
import { TableroOrganizacion } from '@/components/portal/TableroOrganizacion';
import { AlertasYCampanas } from '@/components/tablero/AlertasYCampanas';
import { GraficoArea } from '@/components/graficos/GraficoArea';
import { GraficoMedidor } from '@/components/graficos/GraficoMedidor';
import { GraficoAnillos } from '@/components/graficos/GraficoAnillos';
import { GraficoColumnas } from '@/components/graficos/GraficoColumnas';
import { GraficoRadar } from '@/components/graficos/GraficoRadar';
import { GraficoBurbujas } from '@/components/graficos/GraficoBurbujas';
import { Mosaico } from '@/components/graficos/GraficoMosaico';
import { CalendarioCalor } from '@/components/graficos/GraficoCalor';
import { Chispa } from '@/components/graficos/Chispa';
import { Tarjeta } from '@/components/graficos/Tarjeta';
import { MapaBolivia, type DatosMapa } from '@/components/graficos/MapaBolivia';
import { GraficoRed } from '@/components/graficos/GraficoRed';
import { GraficoHistograma } from '@/components/graficos/GraficoHistograma';
import { GraficoDona } from '@/components/graficos/GraficoDona';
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
  const [mapa, setMapa] = useState<DatosMapa | null>(null);
  const [panorama, setPanorama] = useState<Panorama | null>(null);
  const gestion = usuario?.rol === 'administrador' || usuario?.rol === 'coordinador';

  useEffect(() => {
    api<Resumen>('/informes/resumen').then(setResumen).catch((e) => setError(e.message));
    api<any[]>('/lotes/stock').then(setStock).catch(() => undefined);
    api<typeof tendencia>('/informes/tendencia').then(setTendencia).catch(() => undefined);
    api<any[]>('/lotes/por-vencer?dias=30').then(setPorVencer).catch(() => undefined);
    if (gestion) {
      api<any[]>('/convenios/por-vencer?dias=60').then(setConvenios).catch(() => undefined);
      api<DatosMapa>('/informes/mapa').then(setMapa).catch(() => undefined);
      api<Panorama>('/informes/panorama').then(setPanorama).catch(() => undefined);
    }
  }, [gestion]);

  const principales = resumen
    ? [
        { t: 'Kilos recibidos', v: num(resumen.kgRecibidos), href: '/donaciones', serie: tendencia.map((m) => m.kgRecibidos), color: 'var(--corazon)' },
        { t: 'Personas que recibieron alimento', v: num(resumen.personasBeneficiadas), href: '/entregas', serie: tendencia.map((m) => m.personasBeneficiadas), color: 'var(--hoja)' },
        { t: 'Solicitudes por atender', v: num(resumen.solicitudesPendientes), href: '/solicitudes', serie: [] as number[], color: '' },
        gestion
          ? { t: 'Saldo para compras', v: bs(resumen.saldo), href: '/aportes', serie: [] as number[], color: '' }
          : { t: 'Entregas hechas', v: num(resumen.entregas), href: '/entregas', serie: tendencia.map((m) => m.entregas), color: 'var(--pelaje-suave)' },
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
                    {c.serie.length > 1 ? <Chispa valores={c.serie} color={c.color} /> : null}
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
        <StockPanel stock={stock} />
      </div>

      {resumen ? <Indicadores resumen={resumen} gestion={gestion} /> : null}
      {tendencia.length > 0 ? <Tendencia datos={tendencia} /> : null}
      {mapa ? (
        <div className="graficos">
          <MapaBolivia datos={mapa} />
        </div>
      ) : null}
      {panorama ? <PanoramaGraficos datos={panorama} extra={<CalendarioVencimientos lotes={porVencer} />} /> : <CalendarioVencimientos lotes={porVencer} separado />}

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
  return (
    <div className="dos-columnas graficos">
      <GraficoArea
        titulo="Kg recibidos por mes"
        periodo="en los últimos 6 meses"
        color="rojo"
        unidad="kg"
        vacio="Aún no se recibieron donaciones en estos meses."
        datos={datos.map((d) => ({ etiqueta: nombreMes(d.mes), valor: d.kgRecibidos, detalle: `${d.donaciones} donación(es) recibida(s)` }))}
      />
      <GraficoArea
        titulo="Personas beneficiadas por mes"
        periodo="en los últimos 6 meses"
        color="verde"
        unidad="personas"
        vacio="Aún no hay entregas en estos meses."
        datos={datos.map((d) => ({ etiqueta: nombreMes(d.mes), valor: d.personasBeneficiadas, detalle: `${d.entregas} entrega(s)` }))}
      />
      <GraficoColumnas
        titulo="Donaciones y entregas por mes"
        ayuda="Compara lo que entra con lo que sale cada mes."
        categorias={datos.map((d) => nombreMes(d.mes))}
        series={[
          { nombre: 'Donaciones', color: 'var(--naranja-oso)', valores: datos.map((d) => d.donaciones) },
          { nombre: 'Entregas', color: 'var(--hoja)', valores: datos.map((d) => d.entregas) },
        ]}
      />
      <MesActual datos={datos} />
      <GraficoRadar
        titulo="Los últimos 3 meses de un vistazo"
        ayuda="Cada punta es una medida. Una figura más grande es un mes más activo."
        ejes={['Kg recibidos', 'Donaciones', 'Personas', 'Entregas']}
        series={datos.slice(-3).map((d, i, a) => ({
          nombre: nombreMes(d.mes),
          color: ['var(--pelaje-suave)', 'var(--naranja-oso)', 'var(--corazon)'][i + 3 - a.length],
          valores: [d.kgRecibidos, d.donaciones, d.personasBeneficiadas, d.entregas],
        }))}
      />
      <GraficoBurbujas
        titulo="¿Más kilos, más personas?"
        ayuda="Cada burbuja es un mes; su tamaño es el número de entregas."
        ejeX="Kg recibidos"
        ejeY="Personas"
        ejeZ="Entregas"
        puntos={datos.map((d) => ({ etiqueta: nombreMes(d.mes), x: d.kgRecibidos, y: d.personasBeneficiadas, z: d.entregas }))}
      />
    </div>
  );
}

/* El mes en curso frente al promedio de los meses anteriores */
function MesActual({ datos }: { datos: Mes[] }) {
  const actual = datos.at(-1);
  const previos = datos.slice(0, -1);
  if (!actual || previos.length === 0) return null;
  const prom = (k: keyof Omit<Mes, 'mes'>) => previos.reduce((s, d) => s + d[k], 0) / previos.length;
  return (
    <GraficoAnillos
      titulo={`${nombreMes(actual.mes)} frente al promedio`}
      ayuda="Cada anillo se cierra cuando el mes iguala el promedio de los meses anteriores."
      textoMeta="del promedio"
      anillos={[
        { etiqueta: 'Kg recibidos', valor: actual.kgRecibidos, meta: prom('kgRecibidos'), unidad: 'kg', color: 'var(--corazon)' },
        { etiqueta: 'Donaciones', valor: actual.donaciones, meta: prom('donaciones'), color: 'var(--naranja-oso)' },
        { etiqueta: 'Personas', valor: actual.personasBeneficiadas, meta: prom('personasBeneficiadas'), color: 'var(--hoja)' },
        { etiqueta: 'Entregas', valor: actual.entregas, meta: prom('entregas'), color: 'var(--pelaje-suave)' },
      ]}
    />
  );
}

function Indicadores({ resumen, gestion }: { resumen: Resumen; gestion: boolean }) {
  const pedidos = resumen.entregas + resumen.solicitudesPendientes;
  const medidas = [
    {
      etiqueta: 'Solicitudes atendidas',
      valor: pedidos ? (resumen.entregas / pedidos) * 100 : 0,
      detalle: `${num(resumen.entregas)} entregadas, ${num(resumen.solicitudesPendientes)} por atender`,
    },
    ...(gestion
      ? [
          {
            etiqueta: 'Aportes usados en compras',
            valor: resumen.totalAportes ? (resumen.totalCompras / resumen.totalAportes) * 100 : 0,
            detalle: `${bs(resumen.totalCompras)} de ${bs(resumen.totalAportes)}`,
            lectura: 'alto-atencion' as const,
          },
        ]
      : []),
  ];
  return (
    <div className="graficos">
      <GraficoMedidor titulo="¿Cómo vamos?" ayuda="La aguja muestra el avance: verde va bien, naranja pide atención." medidas={medidas} />
    </div>
  );
}

function StockPanel({ stock }: { stock: any[] }) {
  const [vista, setVista] = useState<'mosaico' | 'tabla'>('mosaico');
  return (
    <Tarjeta
      titulo="Stock por producto"
      ayuda={stock.length && vista === 'mosaico' ? 'Cada cuadro es un producto: más grande, más lotes con stock.' : undefined}
      accion={
        stock.length ? (
          <div className="g-selector" role="radiogroup" aria-label="Ver stock como">
            {(['mosaico', 'tabla'] as const).map((v) => (
              <button key={v} type="button" role="radio" aria-checked={vista === v} className={vista === v ? 'activo' : undefined} onClick={() => setVista(v)}>
                {v === 'mosaico' ? 'Mosaico' : 'Tabla'}
              </button>
            ))}
          </div>
        ) : null
      }
    >
      {() =>
        stock.length === 0 ? (
          <p className="vacio">Sin stock todavía. Registra y recibe una donación para crear lotes.</p>
        ) : vista === 'mosaico' ? (
          <div className="g-forma">
            <Mosaico
              alto={300}
              datos={stock.map((s) => ({ etiqueta: s.nombre, valor: s.lotes, detalle: `${num(s.disponible)} ${s.unidad} disponibles` }))}
              unidad="lote(s)"
            />
          </div>
        ) : (
          <div className="tabla-contenedor g-forma">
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
        )
      }
    </Tarjeta>
  );
}

function CalendarioVencimientos({ lotes, separado = false }: { lotes: any[]; separado?: boolean }) {
  const porDia = new Map<string, { cantidad: number; nombres: string[] }>();
  for (const l of lotes) {
    const v = new Date(String(l.vencimiento));
    if (Number.isNaN(v.getTime())) continue;
    const f = fechaBolivia(v);
    const d = porDia.get(f) ?? { cantidad: 0, nombres: [] };
    d.cantidad += 1;
    d.nombres.push(String(ref(l.productoId)));
    porDia.set(f, d);
  }
  const dias = [...porDia].map(([fecha, d]) => ({ fecha, cantidad: d.cantidad, detalle: d.nombres.slice(0, 3).join(', ') + (d.nombres.length > 3 ? '…' : '') }));
  return (
    <Tarjeta titulo="Calendario de vencimientos" ayuda="Las próximas 5 semanas. Más rojo, más lotes vencen ese día." className={separado ? 'separado' : undefined}>
      {() => <CalendarioCalor dias={dias} inicio={new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' })} />}
    </Tarjeta>
  );
}

interface Panorama {
  frecuencia: { donaciones: number[]; entregas: number[] };
  pesosKg: number[];
  composicion: { tipo: string; organizaciones: number; personas: number }[];
  red: { donantes: { nombre: string; kg: number }[]; beneficiarios: { nombre: string; personas: number }[] };
}

const DIAS_SEMANA = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

function PanoramaGraficos({ datos, extra }: { datos: Panorama; extra: React.ReactNode }) {
  return (
    <>
      <div className="graficos">
        <GraficoRed
          titulo="Cómo viaja la ayuda"
          ayuda="Los últimos 90 días: los donantes que más aportaron y las organizaciones que más personas atendieron. Una línea más gruesa es más ayuda."
          donantes={datos.red.donantes.map((d) => ({ nombre: d.nombre, valor: d.kg }))}
          beneficiarios={datos.red.beneficiarios.map((b) => ({ nombre: b.nombre, valor: b.personas }))}
        />
      </div>
      <div className="dos-columnas graficos">
        <GraficoHistograma
          titulo="¿De qué tamaño son las donaciones?"
          ayuda="El último año. Cada columna cuenta cuántas donaciones trajeron esa cantidad de kilos."
          valores={datos.pesosKg}
          unidad="kg"
          color="var(--naranja-oso)"
        />
        <GraficoColumnas
          titulo="¿Qué días hay más movimiento?"
          ayuda="Donaciones recibidas y entregas hechas por día de la semana, últimos 90 días."
          categorias={DIAS_SEMANA}
          series={[
            { nombre: 'Donaciones', color: 'var(--naranja-oso)', valores: datos.frecuencia.donaciones },
            { nombre: 'Entregas', color: 'var(--hoja)', valores: datos.frecuencia.entregas },
          ]}
        />
        <GraficoDona
          titulo="Personas atendidas por tipo de organización"
          unidad="personas"
          vacio="Todavía no hay organizaciones verificadas."
          datos={datos.composicion.map((c) => ({ etiqueta: `${etiqueta(c.tipo)} (${c.organizaciones})`, valor: c.personas }))}
        />
        {extra}
      </div>
    </>
  );
}

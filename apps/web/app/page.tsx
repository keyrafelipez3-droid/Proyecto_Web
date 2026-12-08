'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { bs, fecha, num, ref } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';
import { TableroDonante } from '@/components/portal/TableroDonante';
import { TableroOrganizacion } from '@/components/portal/TableroOrganizacion';
import { AlertasYCampanas } from '@/components/tablero/AlertasYCampanas';
import { GraficoArea } from '@/components/graficos/GraficoArea';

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
  kgEntregados?: number;
  kgMerma?: number;
  co2EvitadoKg?: number;
  productosSinPeso?: number;
  personasAtendidasMes?: number;
  organizacionesQueInforman?: number;
}

interface Mes {
  mes: string;
  kgRecibidos: number;
  donaciones: number;
  personasBeneficiadas: number;
  entregas: number;
}

interface Stock {
  productoId: string;
  nombre: string;
  unidad: string;
  disponible: number;
  lotes: number;
}

interface LotePorVencer {
  _id: string;
  codigo: string;
  vencimiento?: string;
  productoId?: { nombre?: string };
  disponible: number;
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const mesCorto = (m: string) => `${MESES[Math.max(0, Math.min(11, Number(m.slice(5, 7)) - 1))]} ${m.slice(2, 4)}`;

export default function Inicio() {
  const { usuario } = useSesion();
  if (usuario?.rol === 'donante') return <TableroDonante />;
  if (usuario?.rol === 'organizacion') return <TableroOrganizacion />;
  return <TableroOperativo />;
}

function TableroOperativo() {
  const { usuario } = useSesion();
  const gestion = usuario?.rol === 'administrador' || usuario?.rol === 'coordinador';
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [tendencia, setTendencia] = useState<Mes[]>([]);
  const [stock, setStock] = useState<Stock[]>([]);
  const [porVencer, setPorVencer] = useState<LotePorVencer[]>([]);
  const [error, setError] = useState('');
  const [errorStock, setErrorStock] = useState(false);
  const [stockCargado, setStockCargado] = useState(false);
  const [errorVencimientos, setErrorVencimientos] = useState(false);
  const [vencimientosCargados, setVencimientosCargados] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    const opciones = { signal: control.signal };
    api<Resumen>('/informes/resumen', opciones)
      .then(setResumen)
      .catch((e) => { if (!control.signal.aborted) setError((e as Error).message); });
    api<Mes[]>('/informes/tendencia', opciones)
      .then(setTendencia)
      .catch(() => undefined);
    api<Stock[]>('/lotes/stock', opciones)
      .then((d) => { if (!control.signal.aborted) { setStock(d); setStockCargado(true); } })
      .catch(() => { if (!control.signal.aborted) setErrorStock(true); });
    api<LotePorVencer[]>('/lotes/por-vencer?dias=30', opciones)
      .then((d) => { if (!control.signal.aborted) { setPorVencer(d); setVencimientosCargados(true); } })
      .catch(() => { if (!control.signal.aborted) setErrorVencimientos(true); });
    return () => control.abort();
  }, []);

  const hoy = new Date().toLocaleDateString('es-BO', {
    timeZone: 'America/La_Paz', weekday: 'long', day: 'numeric', month: 'long',
  });
  const principales = resumen ? [
    { titulo: 'Kilos recibidos', valor: `${num(resumen.kgRecibidos)} kg`, href: '/donaciones' },
    resumen.personasAtendidasMes
      ? { titulo: `Personas atendidas por mes (informan ${num(resumen.organizacionesQueInforman)} organizaciones)`, valor: num(resumen.personasAtendidasMes), href: '/reportes' }
      : { titulo: 'Personas reportadas en entregas', valor: num(resumen.personasBeneficiadas), href: '/entregas' },
    { titulo: 'Kilos entregados', valor: `${num(resumen.kgEntregados)} kg`, href: '/informes' },
    { titulo: 'CO2 evitado', valor: `${num(resumen.co2EvitadoKg)} kg`, href: '/informes' },
    { titulo: 'Solicitudes pendientes', valor: num(resumen.solicitudesPendientes), href: '/solicitudes' },
    gestion
      ? { titulo: 'Saldo para compras', valor: bs(resumen.saldo), href: '/aportes' }
      : { titulo: 'Lotes con existencias', valor: num(resumen.lotesActivos), href: '/lotes' },
  ] : [];

  // Cada pantalla responde una pregunta distinta: registro, recepción, stock, solicitud o entrega.
  const pasos = [
    ...(gestion ? [{ titulo: '1. Donantes', detalle: '¿Quién aporta?', href: '/donantes' }] : []),
    { titulo: 'Donaciones', detalle: '¿Qué alimentos ingresan?', href: '/donaciones' },
    { titulo: 'Lotes', detalle: '¿Qué tenemos y dónde?', href: '/lotes' },
    { titulo: 'Solicitudes', detalle: '¿Qué hace falta entregar?', href: '/solicitudes' },
    { titulo: 'Entregas', detalle: '¿A quién se entregó?', href: '/entregas' },
  ];

  return (
    <div className="pagina tablero-operativo">
      <header className="pagina-cabecera">
        <div>
          <p className="tablero-etiqueta">RESUMEN OPERATIVO</p>
          <h1>Hola, {usuario?.nombre?.split(' ')[0] ?? 'equipo'}</h1>
          <p className="descripcion">{hoy}. Lo prioritario del Banco de Alimentos, en un solo lugar.</p>
        </div>
        <Link href="/informes" className="boton secundario">Ver informes detallados</Link>
      </header>

      {error ? <div className="error" role="alert">No se pudo cargar el resumen: {error}</div> : null}
      {resumen?.productosSinPeso ? (
        <div className="aviso">
          {resumen.productosSinPeso} producto(s) por unidad o paquete no tienen peso en kg: sus entregas no suman en los kg ni en el CO2. <Link href="/productos">Complétalo en Productos</Link>.
        </div>
      ) : null}
      <AlertasYCampanas />

      <section className="panel flujo-panel" aria-labelledby="flujo-titulo">
        <div className="cabecera-panel-enlace">
          <div>
            <h2 id="flujo-titulo">Recorrido de la ayuda</h2>
            <p className="ayuda">Cada módulo representa una etapa diferente. Los registros se conectan entre sí.</p>
          </div>
        </div>
        <ol className="flujo-pasos">
          {pasos.map((paso, indice) => (
            <li key={paso.href}>
              <Link href={paso.href}>
                <span className="flujo-numero">{indice + 1}</span>
                <span><strong>{paso.titulo.replace(/^\d+\. /, '')}</strong><small>{paso.detalle}</small></span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-label="Indicadores principales" className="tarjetas">
        {resumen ? principales.map((d) => (
          <Link key={d.titulo} href={d.href} className="tarjeta">
            <span className="tarjeta-valor">{d.valor}</span>
            <span className="tarjeta-titulo">{d.titulo}</span>
          </Link>
        )) : error ? null : <p className="ayuda">Cargando indicadores…</p>}
      </section>
      <p className="ayuda nota-contadores">
        Las personas reportadas son la suma de las atenciones registradas; no necesariamente son personas únicas.
      </p>

      <div className="dos-columnas separado-arriba">
        <section className="panel">
          <div className="cabecera-panel-enlace"><h2>Inventario actual</h2><Link href="/lotes">Ver todos los lotes</Link></div>
          {errorStock ? <p className="error">No se pudo consultar el stock.</p> : stock.length ? (
            <div className="tabla-contenedor">
              <table className="tabla compacta">
                <thead><tr><th>Producto</th><th className="num">Disponible</th><th className="num">Lotes</th></tr></thead>
                <tbody>{[...stock].sort((a, b) => b.lotes - a.lotes).slice(0, 6).map((s) => (
                  <tr key={s.productoId}><td>{s.nombre}</td><td className="num">{num(s.disponible)} {s.unidad}</td><td className="num">{num(s.lotes)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          ) : <p className="vacio">{stockCargado ? 'No hay existencias registradas todavía.' : 'Consultando inventario…'}</p>}
        </section>
        <section className="panel">
          <div className="cabecera-panel-enlace"><h2>Vencidos y próximos a vencer</h2><Link href="/lotes">Revisar lotes</Link></div>
          {errorVencimientos ? <p className="error">No se pudo consultar los vencimientos.</p> : porVencer.length ? (
            <ul className="lista-simple vencimientos-lista">
              {porVencer.slice(0, 6).map((l) => (
                <li key={l._id}>
                  <Link href={`/lotes/${l._id}`}><strong>{l.codigo}</strong> · {ref(l.productoId)}</Link>
                  <span>{fecha(l.vencimiento)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="vacio">{vencimientosCargados ? 'No hay lotes vencidos ni que venzan dentro de los próximos 30 días.' : 'Consultando vencimientos…'}</p>}
        </section>
      </div>

      {tendencia.length > 0 ? (
        <section className="separado-arriba" aria-labelledby="tendencias-titulo">
          <div className="cabecera-panel-enlace">
            <h2 id="tendencias-titulo">Evolución de los últimos seis meses</h2>
            <Link href="/informes">Exportar reportes</Link>
          </div>
          <div className="dos-columnas graficos">
            <GraficoArea titulo="Alimentos recibidos por mes" periodo="Últimos 6 meses" color="rojo" unidad="kg"
              datos={tendencia.map((m) => ({ etiqueta: mesCorto(m.mes), valor: m.kgRecibidos, detalle: `${num(m.donaciones)} donaciones` }))}
              vacio="Todavía no hay donaciones recibidas en el periodo." />
            <GraficoArea titulo="Personas reportadas en entregas por mes" periodo="Últimos 6 meses" color="verde" unidad="personas"
              datos={tendencia.map((m) => ({ etiqueta: mesCorto(m.mes), valor: m.personasBeneficiadas, detalle: `${num(m.entregas)} entregas` }))}
              vacio="Todavía no hay entregas en el periodo." />
          </div>
        </section>
      ) : null}
    </div>
  );
}

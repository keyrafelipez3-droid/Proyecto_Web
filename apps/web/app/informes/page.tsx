'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, API_URL, Pagina, sesion } from '@/lib/api';
import { etiqueta, fecha, fechaHora, num } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';
import { GraficoDistribucion } from '@/components/graficos/GraficoDistribucion';

interface Columna {
  clave: string;
  titulo: string;
  numero?: boolean;
  fecha?: boolean;
  fechaHora?: boolean;
}
interface Informe {
  titulo: string;
  columnas: Columna[];
  filas: Record<string, unknown>[];
  totales: Record<string, number>;
  saldoInicial?: number;
  nota?: string;
}

const TIPOS = [
  { id: 'donaciones', texto: 'Donaciones por donante', fechas: true, roles: ['administrador', 'coordinador'] },
  { id: 'entregas', texto: 'Entregas por beneficiario', fechas: true, roles: ['administrador', 'coordinador'] },
  { id: 'kardex', texto: 'Kardex por producto', fechas: true, roles: ['administrador', 'coordinador', 'voluntario'] },
  { id: 'inventario', texto: 'Inventario actual', fechas: false, roles: ['administrador', 'coordinador', 'voluntario'] },
  { id: 'aprovechamiento', texto: 'Aprovechamiento (kg y CO2)', fechas: true, roles: ['administrador', 'coordinador'] },
  { id: 'beneficiarios', texto: 'Personas atendidas (informes mensuales)', fechas: true, roles: ['administrador', 'coordinador'] },
] as const;

const GRAFICOS: Record<string, { titulo: string; etiqueta: string; valor: string; unidad: string; color: 'rojo' | 'verde' }> = {
  donaciones: { titulo: 'Kg recibidos por donante', etiqueta: 'donante', valor: 'kg', unidad: 'kg', color: 'rojo' },
  entregas: { titulo: 'Personas beneficiadas por beneficiario', etiqueta: 'beneficiario', valor: 'personas', unidad: 'personas', color: 'verde' },
  aprovechamiento: { titulo: 'Kg entregados por mes', etiqueta: 'mes', valor: 'kgEntregados', unidad: 'kg', color: 'verde' },
  beneficiarios: { titulo: 'Personas atendidas el último mes informado', etiqueta: 'organizacion', valor: 'personasUltimoMes', unidad: 'personas', color: 'verde' },
};

const primerDiaMes = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString('en-CA');
};

export default function InformesPage() {
  const { usuario } = useSesion();
  const tipos = TIPOS.filter((t) => (t.roles as readonly string[]).includes(usuario?.rol ?? ''));
  const [tipo, setTipo] = useState<string>(tipos[0]?.id ?? 'inventario');
  const [desde, setDesde] = useState(primerDiaMes());
  const [hasta, setHasta] = useState(new Date().toLocaleDateString('en-CA'));
  const [productoId, setProductoId] = useState('');
  const [productos, setProductos] = useState<{ _id: string; nombre: string }[]>([]);
  const [informe, setInforme] = useState<Informe | null>(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const actual = TIPOS.find((t) => t.id === tipo)!;

  useEffect(() => {
    api<Pagina<{ _id: string; nombre: string }>>('/productos?activo=true&limit=100')
      .then((r) => {
        setProductos(r.data);
        setProductoId((p) => p || r.data[0]?._id || '');
      })
      .catch(() => undefined);
  }, []);

  const consulta = useCallback(() => {
    const p = new URLSearchParams();
    if (actual.fechas) {
      if (desde) p.set('desde', desde);
      if (hasta) p.set('hasta', hasta);
    }
    if (tipo === 'kardex') p.set('productoId', productoId);
    return `/informes/${tipo}?${p}`;
  }, [actual.fechas, desde, hasta, tipo, productoId]);

  const errorFechas = actual.fechas && desde && hasta && desde > hasta ? '"Desde" no puede ser posterior a "Hasta"' : '';

  useEffect(() => {
    const controller = new AbortController();
    if (errorFechas || (tipo === 'kardex' && !productoId)) {
      setInforme(null);
      setCargando(false);
      return () => controller.abort();
    }
    setInforme(null); // no mezclar el informe anterior con filtros nuevos
    setCargando(true);
    setError('');
    api<Informe>(consulta(), { signal: controller.signal })
      .then((respuesta) => { if (!controller.signal.aborted) setInforme(respuesta); })
      .catch((e) => {
        if (!controller.signal.aborted) { setInforme(null); setError((e as Error).message); }
      })
      .finally(() => { if (!controller.signal.aborted) setCargando(false); });
    return () => controller.abort();
  }, [consulta, errorFechas, tipo, productoId]);

  const descargar = async () => {
    try {
      setError('');
      const res = await fetch(`${API_URL}${consulta()}&formato=csv`, {
        headers: { Authorization: `Bearer ${sesion.token()}` },
      });
      if (!res.ok) throw new Error('No se pudo descargar el informe');
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = `${tipo}-${new Date().toLocaleDateString('en-CA')}.csv`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(`Error de descarga: ${(e as Error).message}`);
    }
  };

  const grafico = GRAFICOS[tipo];

  const valor = (f: Record<string, unknown>, c: Columna) => {
    const v = f[c.clave];
    if (c.fecha) return fecha(v);
    if (c.fechaHora) return fechaHora(v);
    if (c.numero) return num(v);
    if (c.clave === 'tipo' || c.clave === 'estado') return etiqueta(v);
    return v === null || v === undefined || v === '' ? '—' : String(v);
  };

  return (
    <div className="pagina">
      <header className="pagina-cabecera">
        <div>
          <h1>Informes</h1>
          <p className="descripcion">Reportes detallados para consultar, exportar como CSV compatible con Excel o imprimir en PDF. El inicio solo muestra un resumen.</p>
        </div>
        <div className="no-imprimir" style={{ display: 'flex', gap: 8 }}>
          <button className="boton secundario" onClick={descargar} disabled={!informe}>
            Descargar CSV (Excel)
          </button>
          <button className="boton" onClick={() => window.print()} disabled={!informe}>
            Imprimir / PDF
          </button>
        </div>
      </header>

      <div className="pestanas no-imprimir" role="tablist">
        {tipos.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={t.id === tipo}
            className={`pestana ${t.id === tipo ? 'activa' : ''}`}
            onClick={() => {
              if (t.id === tipo) return;
              setInforme(null);
              setTipo(t.id);
              // Los informes mensuales y el aprovechamiento se leen por meses: se muestran los últimos 6
              if ((t.id === 'beneficiarios' || t.id === 'aprovechamiento') && desde === primerDiaMes()) {
                const d = new Date();
                setDesde(new Date(d.getFullYear(), d.getMonth() - 5, 1).toLocaleDateString('en-CA'));
              }
            }}
          >
            {t.texto}
          </button>
        ))}
      </div>

      <div className="barra no-imprimir filtros-informe">
        {tipo === 'kardex' ? (
          <label className="campo">
            <span className="campo-etiqueta">Producto</span>
            <select value={productoId} onChange={(e) => setProductoId(e.target.value)}>
              {productos.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {actual.fechas ? (
          <>
            <label className={`campo ${errorFechas ? 'con-error' : ''}`}>
              <span className="campo-etiqueta">Desde</span>
              <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
            </label>
            <label className={`campo ${errorFechas ? 'con-error' : ''}`}>
              <span className="campo-etiqueta">Hasta</span>
              <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
            </label>
          </>
        ) : null}
      </div>
      {errorFechas ? <div className="error">{errorFechas}</div> : null}
      {error ? <div className="error">{error}</div> : null}
      {cargando ? <p className="ayuda" role="status">Cargando el informe seleccionado…</p> : null}

      {informe && grafico && informe.filas.some((f) => Number(f[grafico.valor] ?? 0) > 0) ? (
        <GraficoDistribucion
          titulo={grafico.titulo}
          unidad={grafico.unidad}
          datos={informe.filas.map((f) => ({ etiqueta: String(f[grafico.etiqueta] ?? '—'), valor: Number(f[grafico.valor] ?? 0) }))}
        />
      ) : null}

      {informe ? (
        <section className="panel informe">
          <div className="informe-cabecera">
            <img src="/marca/jucumari-icono.svg" alt="" width={48} height={48} />
            <div>
              <h2>{informe.titulo}</h2>
              <p className="ayuda">
                Banco de Alimentos de Bolivia
                {actual.fechas ? ` · del ${fecha(desde)} al ${fecha(hasta)}` : ''} · generado el {new Date().toLocaleString('es-BO')}
              </p>
            </div>
          </div>
          {informe.saldoInicial !== undefined ? <p className="ayuda">Saldo al inicio del periodo: {num(informe.saldoInicial)}</p> : null}
          {informe.nota ? <p className="ayuda">{informe.nota}</p> : null}
          <div className="tabla-contenedor">
            <table className="tabla compacta">
              <thead>
                <tr>
                  {informe.columnas.map((c) => (
                    <th key={c.clave} className={c.numero ? 'num' : undefined}>
                      {c.titulo}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {informe.filas.length === 0 ? (
                  <tr>
                    <td colSpan={informe.columnas.length} className="vacio">
                      {cargando ? 'Cargando…' : 'No hay datos en este periodo.'}
                    </td>
                  </tr>
                ) : (
                  informe.filas.map((f, i) => (
                    <tr key={i}>
                      {informe.columnas.map((c) => (
                        <td key={c.clave} className={c.numero ? 'num' : undefined}>
                          {valor(f, c)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
              {informe.filas.length > 0 ? (
                <tfoot>
                  <tr>
                    {informe.columnas.map((c, i) => (
                      <td key={c.clave} className={c.numero ? 'num' : undefined}>
                        {i === 0 ? <strong>Total</strong> : informe.totales[c.clave] !== undefined ? <strong>{num(informe.totales[c.clave])}</strong> : ''}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}

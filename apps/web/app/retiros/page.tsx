'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { CrudPage } from '@/components/ui/CrudPage';
import { api, Pagina, subirArchivo } from '@/lib/api';
import { etiqueta, fecha, num } from '@/lib/formato';
import { useSesion } from '@/lib/sesion';

const ORIGENES = ['fabricante', 'senasag', 'donante', 'interno'];

function NuevoRetiro({ alCrear }: { alCrear: () => void }) {
  const router = useRouter();
  const [productos, setProductos] = useState<any[]>([]);
  const [f, setF] = useState({ productoId: '', loteFabricante: '', vencimiento: '', motivo: '', origenAviso: 'fabricante' });
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vista, setVista] = useState<any>(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api<Pagina<any>>('/productos?activo=true&limit=100&orden=nombre&dir=asc').then((r) => setProductos(r.data)).catch(() => undefined);
  }, []);

  const filtro = () => {
    const p = new URLSearchParams({ productoId: f.productoId });
    if (f.loteFabricante.trim()) p.set('loteFabricante', f.loteFabricante.trim());
    if (f.vencimiento) p.set('vencimiento', f.vencimiento);
    return p;
  };

  const revisar = async () => {
    setError('');
    setVista(null);
    if (!f.productoId) return setError('Elige el producto');
    try {
      setVista(await api(`/retiros/vista-previa?${filtro()}`));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const iniciar = async () => {
    setError('');
    if (f.motivo.trim().length < 5) return setError('Explica el motivo del retiro');
    setEnviando(true);
    try {
      const documentoId = archivo ? (await subirArchivo(archivo, 'retiros'))._id : undefined;
      const r = await api<{ _id: string }>('/retiros', {
        method: 'POST',
        body: { ...f, loteFabricante: f.loteFabricante.trim() || undefined, vencimiento: f.vencimiento || undefined, documentoId },
      });
      alCrear();
      router.push(`/retiros/${r._id}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF({ ...f, [k]: e.target.value });
    if (k !== 'motivo' && k !== 'origenAviso') setVista(null);
  };

  return (
    <section className="panel">
      <h2>Iniciar un retiro</h2>
      <p className="ayuda">
        Cuando el fabricante, SENASAG o un donante avisan que un producto no es seguro: el sistema bloquea los lotes en bodega (no se pueden entregar) y lista las organizaciones que ya lo
        recibieron para avisarles.
      </p>
      <div className="formulario-panel">
        <label>
          Producto
          <select value={f.productoId} onChange={set('productoId')}>
            <option value="">Elige…</option>
            {productos.map((p) => (
              <option key={p._id} value={p._id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>
        <label>
          Lote del fabricante <span>vacío = todos los lotes</span>
          <input value={f.loteFabricante} onChange={set('loteFabricante')} placeholder="Ej. L2611A" />
        </label>
        <label>
          Fecha impresa <span>vacío = todas</span>
          <input type="date" value={f.vencimiento} onChange={set('vencimiento')} />
        </label>
        <button type="button" className="boton secundario" onClick={revisar}>
          Ver qué afecta
        </button>
      </div>
      {vista ? (
        <div className="separado">
          <p>
            <strong>{vista.lotes.length}</strong> lote(s) con <strong>{num(vista.totalEnBodega)} {vista.producto.unidad}</strong> en bodega y <strong>{vista.entregas.length}</strong> entrega(s) con{' '}
            <strong>
              {num(vista.totalEntregado)} {vista.producto.unidad}
            </strong>{' '}
            ya repartidos.
          </p>
          {vista.entregas.length ? (
            <ul>
              {vista.entregas.map((e: any) => (
                <li key={e.entregaId}>
                  {fecha(e.fecha)} · {e.beneficiario} · {num(e.cantidad)} {vista.producto.unidad}
                </li>
              ))}
            </ul>
          ) : null}
          {vista.lotes.length ? (
            <div className="formulario-panel separado">
              <label>
                Quién avisó
                <select value={f.origenAviso} onChange={set('origenAviso')}>
                  {ORIGENES.map((o) => (
                    <option key={o} value={o}>
                      {o === 'senasag' ? 'SENASAG' : etiqueta(o)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ancho-total">
                Motivo
                <textarea rows={2} value={f.motivo} onChange={set('motivo')} placeholder="Ej. Posible contaminación con Listeria (comunicado del fabricante)" />
              </label>
              <label>
                Comunicado (PDF o foto) <span>opcional</span>
                <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
              </label>
              <button type="button" className="boton peligro" disabled={enviando} onClick={iniciar}>
                {enviando ? 'Iniciando…' : 'Bloquear lotes e iniciar retiro'}
              </button>
            </div>
          ) : (
            <p className="ayuda">Ningún lote coincide.</p>
          )}
        </div>
      ) : null}
      {error ? <div className="error">{error}</div> : null}
    </section>
  );
}

export default function RetirosPage() {
  const { usuario } = useSesion();
  const [version, setVersion] = useState(0);
  const gestiona = usuario?.rol === 'administrador' || usuario?.rol === 'coordinador';
  return (
    <CrudPage
      key={version}
      titulo="Retiros de producto"
      descripcion="Trazabilidad hacia adelante: de un lote del fabricante a cada organización que lo recibió."
      endpoint="/retiros"
      singular="retiro"
      puedeCrear={false}
      puedeEditar={false}
      puedeDesactivar={false}
      encabezado={() => (gestiona ? <NuevoRetiro alCrear={() => setVersion((v) => v + 1)} /> : null)}
      columnas={[
        { clave: 'codigo', titulo: 'Código', render: (r) => <Link className="enlace-fuerte" href={`/retiros/${r._id}`}>{r.codigo}</Link> },
        { clave: 'createdAt', titulo: 'Inicio', render: (r) => fecha(r.createdAt) },
        { clave: 'producto', titulo: 'Producto' },
        { clave: 'loteFabricante', titulo: 'Lote fabricante', render: (r) => r.loteFabricante || 'Todos' },
        { clave: 'origenAviso', titulo: 'Aviso de', render: (r) => (r.origenAviso === 'senasag' ? 'SENASAG' : etiqueta(r.origenAviso)) },
        { clave: 'lotes', titulo: 'Lotes', ordenable: false, render: (r) => r.lotes?.length ?? 0 },
        { clave: 'entregas', titulo: 'Avisadas', ordenable: false, render: (r) => `${(r.entregas ?? []).filter((e: any) => e.avisadaEn).length} de ${r.entregas?.length ?? 0}` },
        { clave: 'estado', titulo: 'Estado' },
      ]}
      acciones={(r) => (
        <Link className="boton-texto fuerte" href={`/retiros/${r._id}`}>
          {r.estado === 'abierto' ? 'Seguir' : 'Ver'}
        </Link>
      )}
    />
  );
}

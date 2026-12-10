'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { bs, etiqueta, fecha, num } from '@/lib/formato';

export default function ConstanciaPage() {
  const { id } = useParams<{ id: string }>();
  const [c, setC] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/constancias/${id}`).then(setC).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="pagina"><div className="error">{error}</div></div>;
  if (!c) return <div className="pagina">Cargando…</div>;
  const e = c.emisor ?? {};

  return (
    <div className="pagina">
      <div className="fila-acciones no-imprimir">
        <Link className="boton secundario" href="/constancias">
          Volver
        </Link>
        <button className="boton" onClick={() => window.print()}>
          Imprimir o guardar en PDF
        </button>
      </div>
      {!e.nit ? (
        <div className="aviso no-imprimir">Falta el NIT del Banco de Alimentos: el administrador debe configurar BAB_NIT (y BAB_RAZON_SOCIAL, BAB_DIRECCION, BAB_RESPONSABLE_CONSTANCIAS) en el servidor.</div>
      ) : null}
      <article className="hoja">
        {c.anulada ? <div className="anulada">ANULADA · {c.motivoAnulacion}</div> : null}
        <p className="subtitulo">
          <strong>{e.razonSocial}</strong>
          <br />
          {e.nit ? `NIT ${e.nit}` : null}
          {e.direccion ? ` · ${e.direccion}` : null}
          {e.ciudad ? ` · ${e.ciudad}, Bolivia` : null}
        </p>
        <h1>CONSTANCIA DE DONACIÓN {c.tipo === 'especie' ? 'EN ESPECIE' : 'EN DINERO'}</h1>
        <p className="subtitulo">
          N.º <strong>{c.codigo}</strong> · Emitida el {fecha(c.createdAt)}
        </p>
        <p>
          El Banco de Alimentos deja constancia de haber recibido de <strong>{c.donante?.nombre}</strong>
          {c.donante?.nitCi ? <>, con NIT/CI <strong>{c.donante.nitCi}</strong></> : null}
          {c.donante?.direccion ? <>, domiciliado en {c.donante.direccion}</> : null}, en fecha <strong>{fecha(c.fechaDonacion)}</strong>, la siguiente donación
          {c.tipo === 'dinero' && c.formaPago ? <> ({etiqueta(c.formaPago).toLowerCase()})</> : null}, a título gratuito y sin contraprestación:
        </p>
        {c.tipo === 'especie' ? (
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th className="num">Cantidad</th>
                <th>Unidad</th>
                <th className="num">Valor unitario</th>
                <th className="num">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {c.detalle.map((d: any) => (
                <tr key={d.producto}>
                  <td>{d.producto}</td>
                  <td className="num">{num(d.cantidad)}</td>
                  <td>{d.unidad}</td>
                  <td className="num">{bs(d.valorUnitario)}</td>
                  <td className="num">{bs(d.subtotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={4}>Total{c.pesoKg ? ` (peso total ${num(c.pesoKg)} kg)` : ''}</th>
                <th className="num">{bs(c.valorTotal)}</th>
              </tr>
            </tfoot>
          </table>
        ) : null}
        <p>
          Valor total: <strong>{bs(c.valorTotal)}</strong> (<em>{c.valorLiteral}</em>).
        </p>
        <p className="ayuda">
          {c.tipo === 'especie'
            ? 'Valores referenciales de mercado a la fecha de la donación. '
            : null}
          Constancia emitida conforme al Decreto Supremo 24051, art. 18 inciso f), para la deducción de donaciones a entidades sin fines de lucro en el IUE (hasta el 10 % de la utilidad imponible).
          Los alimentos se destinan a personas en situación de vulnerabilidad a través de organizaciones verificadas.
        </p>
        <div className="firmas">
          <div>
            {e.responsable || 'Responsable'}
            <br />
            <small>{e.cargo || 'Banco de Alimentos'}</small>
          </div>
          <div>
            Sello
            <br />
            <small>Banco de Alimentos</small>
          </div>
        </div>
      </article>
    </div>
  );
}

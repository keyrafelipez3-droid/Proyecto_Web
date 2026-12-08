'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { api } from '@/lib/api';
import { fecha, num, ref } from '@/lib/formato';

/** Etiquetas para pegar en cada caja o bolsa: el QR lleva "BAB-LOTE:<código>" y se lee con la app móvil. */
export default function EtiquetasPage() {
  const [lotes, setLotes] = useState<{ lote: any; qr: string }[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const ids = (new URLSearchParams(window.location.search).get('ids') ?? '').split(',').filter((x) => /^[a-f0-9]{24}$/.test(x)).slice(0, 60);
    if (!ids.length) {
      setError('No se indicó ningún lote');
      return;
    }
    Promise.all(
      ids.map(async (id) => {
        const lote = await api<any>(`/lotes/${id}`);
        const qr = await QRCode.toDataURL(`BAB-LOTE:${lote.codigo}`, { margin: 1, width: 260, errorCorrectionLevel: 'M' });
        return { lote, qr };
      }),
    )
      .then(setLotes)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="pagina">
      <div className="fila-acciones no-imprimir">
        <Link className="boton secundario" href="/lotes">
          Volver a lotes
        </Link>
        <button className="boton" onClick={() => window.print()} disabled={!lotes.length}>
          Imprimir
        </button>
        <span className="ayuda">Pega una etiqueta en cada caja o bolsa. Al escanearla con la app se ve el lote, su origen y su fecha.</span>
      </div>
      {error ? <div className="error">{error}</div> : null}
      <div className="etiquetas">
        {lotes.map(({ lote, qr }) => (
          <div key={lote._id} className="etiqueta-lote">
            <img src={qr} alt={`Código QR del lote ${lote.codigo}`} />
            <div>
              <strong>{ref(lote.productoId)}</strong>
              <div>Lote {lote.codigo}</div>
              <div>
                {lote.vencimiento ? `${lote.tipoFecha === 'consumo_preferente' ? 'Consumir pref. antes del' : 'Vence'} ${fecha(lote.vencimiento)}` : 'Sin fecha'}
              </div>
              {lote.loteFabricante ? <div>Lote fabricante: {lote.loteFabricante}</div> : null}
              <div>
                Cantidad: {num(lote.cantidad)} {lote.productoId?.unidad ?? ''}
              </div>
              <small>Banco de Alimentos de Bolivia</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

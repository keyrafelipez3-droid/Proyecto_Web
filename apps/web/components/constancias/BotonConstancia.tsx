'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';

/** Emite (o abre, si ya existe) la constancia de donación de una donación recibida o de un aporte. */
export function BotonConstancia({ tipo, origenId, avisar }: { tipo: 'especie' | 'dinero'; origenId: string; avisar: (t: string) => void }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  return (
    <button
      className="boton-texto"
      disabled={enviando}
      title="Constancia de donación con el valor en Bs (DS 24051, art. 18 f)"
      onClick={async () => {
        setEnviando(true);
        try {
          const c = await api<{ _id: string }>('/constancias', { method: 'POST', body: { tipo, origenId } });
          router.push(`/constancias/${c._id}`);
        } catch (e) {
          avisar((e as Error).message);
        } finally {
          setEnviando(false);
        }
      }}
    >
      {enviando ? 'Emitiendo…' : 'Constancia'}
    </button>
  );
}

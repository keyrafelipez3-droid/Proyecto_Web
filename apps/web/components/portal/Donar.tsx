'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { HandHeart } from 'lucide-react';
import { api } from '@/lib/api';

interface Punto {
  _id: string;
  nombre: string;
  tipo: 'bodega' | 'acopio';
  zona?: string;
}

const COMO = [
  { valor: 'bodega', texto: 'La llevo a una bodega del Banco' },
  { valor: 'recojo', texto: 'Quiero que pasen a recogerla' },
  { valor: 'acopio', texto: 'La dejo en un punto de acopio' },
];

const hoy = () => new Date(Date.now() - 4 * 3600000).toISOString().slice(0, 10);

export function Donar({ alTerminar }: { alTerminar: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const [puntos, setPuntos] = useState<Punto[]>([]);
  const [que, setQue] = useState('');
  const [peso, setPeso] = useState('');
  const [punto, setPunto] = useState('bodega');
  const [lugar, setLugar] = useState('');
  const [fecha, setFecha] = useState(hoy());
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorEnvio, setErrorEnvio] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [gracias, setGracias] = useState(false);
  const primero = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!abierto) return;
    api<Punto[]>('/mi/donante/puntos').then(setPuntos).catch(() => setPuntos([]));
    primero.current?.focus();
    const cerrar = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false);
    window.addEventListener('keydown', cerrar);
    return () => window.removeEventListener('keydown', cerrar);
  }, [abierto]);

  const visibles = puntos.filter((p) => (punto === 'acopio' ? p.tipo === 'acopio' : p.tipo === 'bodega'));

  useEffect(() => {
    if (!visibles.some((p) => p._id === lugar)) setLugar(visibles[0]?._id ?? '');
  }, [punto, puntos]);

  const abrir = () => {
    setQue('');
    setPeso('');
    setPunto('bodega');
    setFecha(hoy());
    setErrores({});
    setErrorEnvio('');
    setGracias(false);
    setAbierto(true);
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!que.trim()) err.que = 'Cuéntanos qué vas a donar';
    if (peso && !(Number(peso) > 0)) err.peso = 'El peso debe ser mayor a cero';
    if (!lugar) err.lugar = punto === 'acopio' ? 'Todavía no hay puntos de acopio abiertos, elige otra opción' : 'Elige el lugar';
    if (!fecha) err.fecha = 'Elige la fecha';
    else if (fecha < hoy()) err.fecha = 'La fecha no puede ser anterior a hoy';
    setErrores(err);
    if (Object.keys(err).length) return;
    setEnviando(true);
    setErrorEnvio('');
    try {
      await api('/mi/donante/donaciones', {
        method: 'POST',
        body: { punto, ubicacionId: lugar, fecha, observaciones: que.trim(), ...(peso ? { pesoKg: Number(peso) } : {}) },
      });
      setGracias(true);
      alTerminar();
    } catch (x) {
      setErrorEnvio(x instanceof Error ? x.message : 'No se pudo enviar, intenta de nuevo');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <button className="boton con-icono boton-donar" onClick={abrir}>
        <HandHeart aria-hidden size={18} />
        Donar
      </button>
      {abierto ? (
        <div className="modal-fondo" onClick={() => setAbierto(false)}>
          {gracias ? (
            <div className="modal modal-chico" role="dialog" aria-modal="true" aria-labelledby="titulo-gracias" onClick={(e) => e.stopPropagation()}>
              <h2 id="titulo-gracias">¡Gracias por donar!</h2>
              <p>
                Tu donación quedó anunciada. El Banco la verá en su lista y, cuando la reciba, aquí vas a ver los kilos y a cuántas personas llegó.
              </p>
              <div className="modal-botones">
                <button className="boton" onClick={() => setAbierto(false)} autoFocus>
                  Listo
                </button>
              </div>
            </div>
          ) : (
            <form className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-donar" onClick={(e) => e.stopPropagation()} onSubmit={enviar} noValidate>
              <h2 id="titulo-donar">Anunciar una donación</h2>
              <p className="ayuda">Cuéntanos qué quieres donar y cuándo. El Banco la revisa y la pesa al recibirla.</p>
              <div className="formulario">
                <label className={`campo campo-textarea ${errores.que ? 'con-error' : ''}`}>
                  <span className="campo-etiqueta">
                    ¿Qué vas a donar?<b aria-hidden> *</b>
                  </span>
                  <textarea
                    ref={primero}
                    rows={3}
                    maxLength={500}
                    placeholder="Por ejemplo: 6 bolsas de arroz de 5 kg y 20 latas de atún"
                    value={que}
                    aria-invalid={Boolean(errores.que)}
                    onChange={(e) => setQue(e.target.value)}
                  />
                  {errores.que ? <span className="error-campo" role="alert">{errores.que}</span> : null}
                </label>
                <label className={`campo campo-number ${errores.peso ? 'con-error' : ''}`}>
                  <span className="campo-etiqueta">Peso aproximado (kg)</span>
                  <input type="number" inputMode="decimal" min={0} step="0.1" value={peso} aria-invalid={Boolean(errores.peso)} onChange={(e) => setPeso(e.target.value)} />
                  {errores.peso ? <span className="error-campo" role="alert">{errores.peso}</span> : <span className="ayuda">Si no lo sabes, déjalo vacío.</span>}
                </label>
                <label className="campo campo-select">
                  <span className="campo-etiqueta">
                    ¿Cómo llega?<b aria-hidden> *</b>
                  </span>
                  <select value={punto} onChange={(e) => setPunto(e.target.value)}>
                    {COMO.map((c) => (
                      <option key={c.valor} value={c.valor}>
                        {c.texto}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={`campo campo-select ${errores.lugar ? 'con-error' : ''}`}>
                  <span className="campo-etiqueta">
                    {punto === 'acopio' ? 'Punto de acopio' : punto === 'recojo' ? 'Bodega que la recibe' : 'Bodega'}
                    <b aria-hidden> *</b>
                  </span>
                  <select value={lugar} aria-invalid={Boolean(errores.lugar)} onChange={(e) => setLugar(e.target.value)}>
                    {visibles.length === 0 ? <option value="">No hay lugares disponibles</option> : null}
                    {visibles.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.nombre}
                        {p.zona ? ` (${p.zona})` : ''}
                      </option>
                    ))}
                  </select>
                  {errores.lugar ? <span className="error-campo" role="alert">{errores.lugar}</span> : null}
                </label>
                <label className={`campo campo-date ${errores.fecha ? 'con-error' : ''}`}>
                  <span className="campo-etiqueta">
                    {punto === 'recojo' ? '¿Desde qué día pueden recogerla?' : '¿Qué día la llevas?'}
                    <b aria-hidden> *</b>
                  </span>
                  <input type="date" min={hoy()} value={fecha} aria-invalid={Boolean(errores.fecha)} onChange={(e) => setFecha(e.target.value)} />
                  {errores.fecha ? <span className="error-campo" role="alert">{errores.fecha}</span> : null}
                </label>
              </div>
              {errorEnvio ? <div className="error">{errorEnvio}</div> : null}
              <div className="modal-botones">
                <button type="button" className="boton secundario" onClick={() => setAbierto(false)}>
                  Cancelar
                </button>
                <button className="boton" disabled={enviando}>
                  {enviando ? 'Enviando…' : 'Anunciar donación'}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : null}
    </>
  );
}

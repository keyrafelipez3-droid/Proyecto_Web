'use client';

import { useState } from 'react';
import { api } from '@/lib/api';

const CAMPOS: [string, string][] = [
  ['ninos', 'Niñas y niños (0 a 11)'],
  ['adolescentes', 'Adolescentes (12 a 17)'],
  ['adultos', 'Adultos (18 a 59)'],
  ['adultosMayores', 'Adultos mayores (60 o más)'],
  ['mujeres', 'Mujeres'],
  ['hombres', 'Hombres'],
  ['conDiscapacidad', 'Con discapacidad'],
];

export const mesAnterior = () => {
  const d = new Date(Date.now() - 4 * 3600000);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - 1);
  return d.toISOString().slice(0, 7);
};

/**
 * Formulario del informe mensual: personas distintas atendidas, raciones y desglose por edad y sexo.
 * La organización lo llena desde su portal; el equipo del banco puede cargar uno entregado en papel (organizacionId).
 */
export function FormularioReporte({ organizacionId, alGuardar }: { organizacionId?: string; alGuardar?: () => void }) {
  const [v, setV] = useState<Record<string, string>>({ mes: mesAnterior() });
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [enviando, setEnviando] = useState(false);
  const n = (k: string) => (v[k] === undefined || v[k] === '' ? undefined : Number(v[k]));

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setOk('');
    const personas = n('personas');
    if (!(personas !== undefined && Number.isInteger(personas) && personas >= 0)) return setError('Escribe cuántas personas distintas atendieron en el mes');
    const edades = ['ninos', 'adolescentes', 'adultos', 'adultosMayores'].reduce((s, k) => s + (n(k) ?? 0), 0);
    if (edades > 0 && edades !== personas) return setError(`Por edades suman ${edades} y el total es ${personas}: deben ser iguales`);
    if ((n('mujeres') ?? 0) + (n('hombres') ?? 0) > personas) return setError('Mujeres y hombres suman más que el total');
    const cuerpo: Record<string, unknown> = { mes: v.mes, personas, observaciones: v.observaciones || undefined };
    for (const k of ['raciones', ...CAMPOS.map((c) => c[0])]) if (n(k) !== undefined) cuerpo[k] = n(k);
    if (organizacionId) cuerpo.organizacionId = organizacionId;
    setEnviando(true);
    try {
      await api(organizacionId ? '/reportes-mensuales' : '/mi/organizacion/reportes', { method: 'POST', body: cuerpo });
      setOk(`Informe de ${v.mes} guardado. Gracias: con estos datos el banco rinde cuentas a donantes y autoridades.`);
      alGuardar?.();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const campo = (k: string, etiq: string) => (
    <label key={k}>
      {etiq}
      <input type="number" min={0} step={1} inputMode="numeric" value={v[k] ?? ''} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
    </label>
  );

  return (
    <form className="panel" onSubmit={enviar} noValidate>
      <h2>Informe del mes</h2>
      <p className="ayuda">Cuenta a cada persona una sola vez en el mes, aunque haya venido varios días. Si te equivocaste, vuelve a enviar el mismo mes y se corrige.</p>
      <div className="formulario-panel">
        <label>
          Mes
          <input type="month" value={v.mes} max={new Date().toISOString().slice(0, 7)} onChange={(e) => setV({ ...v, mes: e.target.value })} />
        </label>
        {campo('personas', 'Personas distintas atendidas')}
        {campo('raciones', 'Raciones, platos o canastas')}
      </div>
      <details className="separado">
        <summary>Desglose por edad y sexo (opcional, recomendado)</summary>
        <div className="formulario-panel separado">{CAMPOS.map(([k, t]) => campo(k, t))}</div>
      </details>
      <label className="campo separado">
        <span className="campo-etiqueta">Observaciones</span>
        <textarea rows={2} value={v.observaciones ?? ''} onChange={(e) => setV({ ...v, observaciones: e.target.value })} />
      </label>
      {error ? <div className="error">{error}</div> : null}
      {ok ? <div className="aviso-ok">{ok}</div> : null}
      <button className="boton" disabled={enviando}>
        {enviando ? 'Guardando…' : 'Enviar informe'}
      </button>
    </form>
  );
}

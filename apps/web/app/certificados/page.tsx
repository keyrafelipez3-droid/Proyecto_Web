'use client';

import { useCallback, useEffect, useState } from 'react';
import { Award, Download, Ban } from 'lucide-react';
import { API_URL, api, sesion } from '@/lib/api';
import { useSesion } from '@/lib/sesion';

type Certificado = {
  _id: string; codigo: string; tipo: 'voluntariado' | 'donacion';
  nombreBeneficiario: string; descripcion: string; cantidadParticipaciones: number;
  pesoKg: number; montoBs: number; fechaEmision: string; nombreAdministrador: string; activo: boolean;
};
type Beneficiario = { id: string; tipo: 'voluntariado' | 'donacion'; nombre: string; detalle: string; usuarioVinculado?: boolean };

const fecha = (v: string) => new Date(v).toLocaleDateString('es-BO', { timeZone: 'America/La_Paz' });

export default function CertificadosPage() {
  const { usuario } = useSesion();
  const admin = usuario?.rol === 'administrador';
  const [certificados, setCertificados] = useState<Certificado[]>([]);
  const [beneficiarios, setBeneficiarios] = useState<Beneficiario[]>([]);
  const [seleccionado, setSeleccionado] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const cargar = useCallback(async () => {
    setError('');
    try {
      const datos = await api<Certificado[]>('/certificados');
      setCertificados(datos);
      if (admin) setBeneficiarios(await api<Beneficiario[]>('/certificados/beneficiarios'));
    } catch (e) { setError((e as Error).message); }
    finally { setCargando(false); }
  }, [admin]);

  useEffect(() => { void cargar(); }, [cargar]);

  const emitir = async (e: React.FormEvent) => {
    e.preventDefault();
    const b = beneficiarios.find((x) => `${x.tipo}:${x.id}` === seleccionado);
    if (!b) return;
    if (b.tipo === 'donacion' && !b.usuarioVinculado) {
      setError('Este donante todavía no tiene una cuenta vinculada. Vincúlala antes de emitir para que pueda consultar su certificado.');
      return;
    }
    setGuardando(true); setError(''); setAviso('');
    try {
      await api('/certificados', { method: 'POST', body: { tipo: b.tipo, beneficiarioId: b.id, ...(descripcion.trim() ? { descripcion: descripcion.trim() } : {}) } });
      setSeleccionado(''); setDescripcion(''); setAviso('Certificado emitido.'); await cargar();
    } catch (err) { setError((err as Error).message); }
    finally { setGuardando(false); }
  };

  const descargar = async (c: Certificado) => {
    setError('');
    try {
      const r = await fetch(`${API_URL}/certificados/${c._id}/pdf`, { headers: { Authorization: `Bearer ${sesion.token()}` } });
      if (!r.ok) { const data = await r.json().catch(() => null); throw new Error(data?.message || `Error ${r.status}`); }
      const blob = await r.blob(); const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = `certificado-${c.codigo}.pdf`; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    } catch (err) { setError((err as Error).message); }
  };

  const anular = async (c: Certificado) => {
    if (!window.confirm(`¿Anular el certificado ${c.codigo}?`)) return;
    setError('');
    try { await api(`/certificados/${c._id}/anular`, { method: 'PATCH' }); setAviso('Certificado anulado.'); await cargar(); }
    catch (err) { setError((err as Error).message); }
  };

  return <div className="pagina">
    <header className="pagina-cabecera">
      <div className="titulo-con-icono"><span className="icono-pagina" aria-hidden><Award size={24} /></span><div><h1>Certificados</h1><p className="descripcion">{admin ? 'Emite certificados con base en participaciones, donaciones y aportes registrados.' : 'Consulta y descarga tus certificados emitidos por el Banco de Alimentos.'}</p></div></div>
    </header>
    {error && <div className="error" role="alert">{error}</div>}{aviso && <div className="aviso" role="status">{aviso}</div>}
    {admin && <section className="panel" aria-labelledby="emitir-titulo"><h2 id="emitir-titulo">Emitir certificado</h2>
      <form onSubmit={emitir} className="formulario">
        <label className="campo"><span>Beneficiario elegible</span><select required value={seleccionado} onChange={(e) => setSeleccionado(e.target.value)}><option value="">Selecciona un beneficiario</option>{beneficiarios.map((b) => <option key={`${b.tipo}-${b.id}`} value={`${b.tipo}:${b.id}`}>{b.tipo === 'voluntariado' ? 'Voluntariado' : 'Donación'} · {b.nombre} · {b.detalle}{b.tipo === 'donacion' && !b.usuarioVinculado ? ' · cuenta sin vincular' : ''}</option>)}</select></label>
        <label className="campo"><span>Descripción (opcional)</span><textarea maxLength={500} rows={3} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} placeholder="Se usará el texto institucional si se deja vacío." /></label>
        <button className="boton" type="submit" disabled={!seleccionado || guardando}>{guardando ? 'Emitiendo…' : 'Emitir certificado'}</button>
      </form>
    </section>}
    <section className="panel" aria-labelledby="historial-titulo"><h2 id="historial-titulo">{admin ? 'Historial de certificados' : 'Mis certificados'}</h2>
      {cargando ? <p role="status">Cargando certificados…</p> : certificados.length === 0 ? <p className="vacio">{admin ? 'Todavía no hay certificados emitidos.' : 'Todavía no tienes certificados emitidos.'}</p> :
      <div className="tabla-contenedor"><table className="tabla"><thead><tr><th>Código</th>{admin && <th>Beneficiario</th>}<th>Tipo</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{certificados.map((c) => <tr key={c._id}>
        <td data-titulo="Código">{c.codigo}</td>{admin && <td data-titulo="Beneficiario">{c.nombreBeneficiario}</td>}
        <td data-titulo="Tipo">{c.tipo === 'voluntariado' ? 'Voluntariado' : 'Donación'}</td><td data-titulo="Fecha">{fecha(c.fechaEmision)}</td>
        <td data-titulo="Estado">{c.activo ? 'Vigente' : 'Anulado'}</td><td data-titulo="Acciones" className="acciones"><button type="button" className="boton-texto fuerte" disabled={!c.activo} onClick={() => void descargar(c)}><Download size={16} aria-hidden /> Descargar PDF</button>{admin && c.activo && <button type="button" className="boton-texto peligro" onClick={() => void anular(c)}><Ban size={16} aria-hidden /> Anular</button>}</td>
      </tr>)}</tbody></table></div>}
    </section>
  </div>;
}

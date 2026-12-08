'use client';

import Link from 'next/link';
import { useState } from 'react';
import { FichaDonante } from '@/components/FichaDonante';
import { CrudPage } from '@/components/ui/CrudPage';
import type { Campo } from '@/components/ui/campos';
import { etiqueta, fecha, num, ref } from '@/lib/formato';
import { hoy } from '@/lib/formato';
import { BotonConstancia } from '@/components/constancias/BotonConstancia';

const camposRecibir: Campo[] = [
  { clave: 'pesoKg', etiqueta: 'Peso total (kg)', tipo: 'number', min: 0, max: 100000, requerido: true },
  {
    clave: 'lotes',
    etiqueta: 'Productos aceptados (cada uno crea un lote)',
    tipo: 'lista',
    subcampos: [
      { clave: 'productoId', etiqueta: 'Producto', tipo: 'ref', endpoint: '/productos?activo=true', requerido: true },
      { clave: 'cantidad', etiqueta: 'Cantidad', tipo: 'number', positivo: true, requerido: true },
      { clave: 'tipoFecha', etiqueta: 'La fecha impresa es', tipo: 'select', opciones: ['vencimiento', 'consumo_preferente'], ayuda: '“Consumir preferentemente antes de”: pasada la fecha se puede entregar si está en buen estado. “Vence”: no.' },
      { clave: 'vencimiento', etiqueta: 'Fecha impresa', tipo: 'date' },
      { clave: 'loteFabricante', etiqueta: 'Lote del fabricante (impreso en el envase)', tipo: 'text', maxLargo: 60, placeholder: 'Ej. L2611A', ayuda: 'Permite encontrar el producto si el fabricante o SENASAG piden retirarlo.' },
      { clave: 'temperaturaRecepcion', etiqueta: 'Temperatura al recibir (°C)', tipo: 'number', min: -60, max: 60, paso: 0.1, ayuda: 'Obligatoria si va a cámara fría (0 a 5 °C) o congelador (-18 °C o menos).' },
      {
        clave: 'ubicacionId',
        etiqueta: 'Guardar en',
        tipo: 'ref',
        endpoint: '/ubicaciones?activo=true',
        mostrar: (u: any) => `${u.nombre} (${u.conservacion})`,
        ayuda: 'Vacío = donde se recibió. Lácteos y frescos van a refrigerado.',
      },
    ],
  },
  {
    clave: 'rechazos',
    etiqueta: 'Productos rechazados (no entran al inventario)',
    tipo: 'lista',
    subcampos: [
      { clave: 'productoId', etiqueta: 'Producto', tipo: 'ref', endpoint: '/productos?activo=true', requerido: true },
      { clave: 'cantidad', etiqueta: 'Cantidad', tipo: 'number', positivo: true, requerido: true },
      { clave: 'motivo', etiqueta: 'Motivo', tipo: 'text', requerido: true, maxLargo: 120 },
    ],
  },
  { clave: 'archivos', etiqueta: 'Fotos, videos o planilla de pesaje', tipo: 'archivos', tabla: 'donaciones', aceptar: '.jpg,.jpeg,.png,.mp4,.pdf,.xlsx' },
];

export default function DonacionesPage() {
  const [ficha, setFicha] = useState<string | null>(null);
  const [vuelta, setVuelta] = useState(0);
  return (
    <>
    <CrudPage
      key={vuelta}
      titulo="Donaciones"
      descripcion="Ingreso de alimentos: del anuncio a la recepción, pesaje, revisión y creación automática de lotes. Toca el nombre del donante para ver sus datos y filtra por donante arriba. No incluye aportes de dinero ni entregas."
      endpoint="/donaciones"
      singular="donación"
      filtro={{ clave: 'estado', opciones: ['anunciada', 'programada', 'recibida', 'rechazada'] }}
      filtrosRef={[{ clave: 'donanteId', etiqueta: 'Donante', endpoint: '/donantes?activo=true' }]}
      inicial={{ fecha: hoy(), punto: 'bodega', estado: 'anunciada' }}
      columnas={[
        { clave: 'fecha', ordenable: true, titulo: 'Fecha', render: (r) => fecha(r.fecha) },
        {
          clave: 'donanteId',
          titulo: 'Donante',
          texto: (r) => ref(r.donanteId),
          render: (r) =>
            r.donanteId?._id ? (
              <button type="button" className="enlace-boton" onClick={() => setFicha(r.donanteId._id)} title="Ver los datos del donante">
                {ref(r.donanteId)}
              </button>
            ) : (
              ref(r.donanteId)
            ),
        },
        { clave: 'punto', titulo: 'Punto', render: (r) => etiqueta(r.punto) },
        { clave: 'ubicacionId', titulo: 'Ubicación', render: (r) => ref(r.ubicacionId) },
        { clave: 'pesoKg', ordenable: true, titulo: 'Peso', render: (r) => `${num(r.pesoKg)} kg` },
        { clave: 'rechazos', titulo: 'Rechazos', render: (r) => r.rechazos?.length || '—' },
        { clave: 'archivos', titulo: 'Fotos', exportar: false, render: (r) => r.archivos?.length ? r.archivos.map((a: any, i: number) => <a key={a._id} href={a.url} target="_blank" rel="noreferrer">{i ? ', ' : ''}{i + 1}</a>) : '—' },
        { clave: 'estado', ordenable: true, titulo: 'Estado' },
      ]}
      campos={[
        { clave: 'donanteId', etiqueta: 'Donante', tipo: 'ref', endpoint: '/donantes?activo=true', requerido: true },
        { clave: 'convenioId', etiqueta: 'Convenio (opcional)', tipo: 'ref', endpoint: '/convenios?estado=vigente', mostrar: (c: any) => `${c.donanteId?.nombre ?? ''} v${c.version}` },
        { clave: 'punto', etiqueta: 'Punto de recepción', tipo: 'select', opciones: ['bodega', 'recojo', 'acopio'], requerido: true },
        { clave: 'ubicacionId', etiqueta: 'Ubicación', tipo: 'ref', endpoint: '/ubicaciones?activo=true', requerido: true },
        { clave: 'campanaId', etiqueta: 'Campaña (si vino de una colecta)', tipo: 'ref', endpoint: '/ubicaciones?tipo=acopio', mostrar: (u: any) => u.campana?.nombre ?? u.nombre },
        { clave: 'fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true },
        { clave: 'estado', etiqueta: 'Estado', tipo: 'select', opciones: ['anunciada', 'programada'] },
        { clave: 'recojoFecha', etiqueta: 'Recojo: día', tipo: 'date', maxDiasFuturos: 90, ayuda: 'Solo si el banco va a recoger. Aparece en la Agenda de recojos.' },
        { clave: 'recojoHora', etiqueta: 'Recojo: hora (HH:MM)', tipo: 'text', patron: { re: /^([01]\d|2[0-3]):[0-5]\d$/, mensaje: 'Escribe la hora como 09:30' }, placeholder: '09:30' },
        { clave: 'recojoDireccion', etiqueta: 'Recojo: dirección', tipo: 'text', maxLargo: 200 },
        { clave: 'recojoVehiculo', etiqueta: 'Recojo: vehículo o placa', tipo: 'text', maxLargo: 60 },
        { clave: 'recojoResponsableId', etiqueta: 'Recojo: quién va', tipo: 'ref', endpoint: '/usuarios/equipo', mostrar: (u: any) => `${u.nombre} (${u.rol ?? u.rolId?.nombre ?? ''})` },
        { clave: 'observaciones', etiqueta: 'Observaciones', tipo: 'textarea' },
      ]}
      puedeEditar={(r) => r.estado === 'anunciada' || r.estado === 'programada'}
      puedeDesactivar={(r) => r.estado !== 'recibida'}
      acciones={(r, ctx) => (
        <>
          <Link className="boton-texto" href={`/donaciones/${r._id}`}>
            Ver
          </Link>
          {r.activo && r.estado === 'recibida' ? <BotonConstancia tipo="especie" origenId={r._id} avisar={ctx.avisar} /> : null}
          {r.activo && (r.estado === 'anunciada' || r.estado === 'programada') ? (
            <button
              className="boton-texto fuerte"
              onClick={() =>
                ctx.abrir({
                  titulo: `Recibir donación de ${ref(r.donanteId)}`,
                  url: `/donaciones/${r._id}/recibir`,
                  metodo: 'POST',
                  campos: camposRecibir,
                  valores: { lotes: [{}], rechazos: [] },
                  preparar: (v) => ({ lotes: [], ...v }),
                  pasos: [
                    { titulo: 'Pesaje y productos', campos: ['pesoKg', 'lotes'] },
                    { titulo: 'Rechazos', campos: ['rechazos'] },
                    { titulo: 'Fotos', campos: ['archivos'] },
                  ],
                  validar: (v) => {
                    const lotes = (v.lotes as any[]) ?? [];
                    const rechazos = (v.rechazos as any[]) ?? [];
                    const hoyStr = new Date().toLocaleDateString('en-CA');
                    const errs: Record<string, string> = {};
                    if (lotes.length === 0 && rechazos.length === 0) errs.rechazos = 'Agrega al menos un producto aceptado o rechazado';
                    if (lotes.length > 0 && !(Number(v.pesoKg) > 0)) errs.pesoKg = 'Indica el peso total recibido';
                    lotes.forEach((l, i) => {
                      if (l.vencimiento && l.vencimiento < hoyStr && l.tipoFecha !== 'consumo_preferente') errs[`lotes.${i}.vencimiento`] = 'Ese producto ya está vencido: regístralo como rechazado';
                    });
                    return errs;
                  },
                })
              }
            >
              Recibir
            </button>
          ) : null}
        </>
      )}
    />
    {ficha ? (
      <FichaDonante
        id={ficha}
        cerrar={() => setFicha(null)}
        filtrar={(id) => {
          window.history.replaceState(null, '', `/donaciones?donanteId=${id}`);
          setFicha(null);
          setVuelta((v) => v + 1);
        }}
      />
    ) : null}
    </>
  );
}

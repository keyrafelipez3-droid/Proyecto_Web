/** Reglas del formulario de movimientos (las mismas que valida la API). */
export const validarMovimiento = (v: any) => {
  const errs: Record<string, string> = {};
  if (v.tipo !== 'traslado' && (v.cantidad === undefined || v.cantidad === '')) errs.cantidad = 'Indica la cantidad';
  else if ((v.tipo === 'salida' || v.tipo === 'merma') && Number(v.cantidad) <= 0) errs.cantidad = 'Debe ser mayor a cero';
  else if (v.tipo === 'ajuste' && Number(v.cantidad) === 0) errs.cantidad = 'Un ajuste no puede ser cero';
  if (v.tipo === 'traslado' && !v.ubicacionDestinoId) errs.ubicacionDestinoId = 'Elige a dónde se traslada el lote';
  if ((v.tipo === 'ajuste' || v.tipo === 'merma') && !String(v.motivo ?? '').trim()) errs.motivo = 'El motivo es obligatorio en ajustes y mermas';
  return errs;
};

import { ConflictException } from '@nestjs/common';
import { Model, Types } from 'mongoose';
import { normalizar, normalizarDocumento } from './texto';

/**
 * Evita registrar dos veces al mismo donante, proveedor u organización (cifras infladas y donaciones
 * repartidas en dos fichas). Compara documento (NIT/CI) y nombre sin tildes, mayúsculas ni signos.
 */
export async function evitarDuplicado(
  model: Model<any>,
  datos: { nombre?: string; documento?: string; campoDocumento?: string },
  opciones: { excluirId?: string; filtro?: Record<string, unknown>; que: string; mismoNombre?: (otro: Record<string, unknown>) => boolean },
) {
  const campoDoc = datos.campoDocumento ?? 'nitCi';
  const doc = normalizarDocumento(datos.documento);
  const nombre = normalizar(datos.nombre);
  if (!doc && !nombre) return;
  const filtro: Record<string, unknown> = { ...(opciones.filtro ?? {}) };
  if (opciones.excluirId) filtro._id = { $ne: new Types.ObjectId(opciones.excluirId) };
  const otros = await model.find(filtro).select(`nombre ${campoDoc} tipo geo`).lean();
  for (const o of otros as Record<string, unknown>[]) {
    // "0" o "1" de relleno no cuentan como documento
    if (doc.length >= 5 && normalizarDocumento(o[campoDoc] as string) === doc) {
      throw new ConflictException(`Ya existe ${opciones.que} "${o.nombre}" con el mismo NIT o carnet: usa esa ficha en vez de crear otra`);
    }
    if (nombre && normalizar(o.nombre as string) === nombre && (opciones.mismoNombre?.(o) ?? true)) {
      throw new ConflictException(`Ya existe ${opciones.que} llamado "${o.nombre}": usa esa ficha o cambia el nombre si es otra`);
    }
  }
}

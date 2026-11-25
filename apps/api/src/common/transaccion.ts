import { Logger } from '@nestjs/common';
import { ClientSession, Connection } from 'mongoose';

const logger = new Logger('Transaccion');
let avisado = false;

/**
 * Ejecuta fn dentro de una transacción de MongoDB (session.withTransaction).
 * Atlas siempre soporta transacciones. Si la base es un servidor suelto sin réplica
 * (solo pasa en algunas instalaciones locales), se ejecuta sin transacción y se avisa una vez.
 */
export async function enTransaccion<T>(
  connection: Connection,
  fn: (session: ClientSession | undefined) => Promise<T>,
): Promise<T> {
  const session = await connection.startSession();
  try {
    let resultado: T | undefined;
    await session.withTransaction(async () => {
      resultado = await fn(session);
    });
    return resultado as T;
  } catch (e) {
    const err = e as { code?: number; message?: string };
    if (err.code === 20 || /Transaction numbers are only allowed/.test(err.message ?? '')) {
      if (!avisado) {
        logger.warn('MongoDB sin réplica: las operaciones de inventario se ejecutan sin transacción');
        avisado = true;
      }
      return fn(undefined);
    }
    throw e;
  } finally {
    await session.endSession();
  }
}

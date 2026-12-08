import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { Error as MongooseError, mongo } from 'mongoose';

const ETIQUETAS: Record<string, string> = {
  email: 'email',
  nombre: 'nombre',
  codigo: 'código',
  usuarioId: 'usuario vinculado',
};

/**
 * Traduce los errores de MongoDB/Mongoose a respuestas HTTP claras en vez de un 500:
 * - clave duplicada (índice único, código 11000) → 409 Conflict
 * - id mal formado (CastError) o validación del esquema (ValidationError) → 400 Bad Request
 * Así la regla de unicidad vive en la base de datos (índice único) y no solo en el código.
 */
@Catch(mongo.MongoServerError, MongooseError.CastError, MongooseError.ValidationError)
export class MongoExcepcionFilter implements ExceptionFilter {
  private readonly logger = new Logger('MongoExcepcion');

  catch(error: Error & { code?: number; keyValue?: Record<string, unknown> }, host: ArgumentsHost) {
    const reply = host.switchToHttp().getResponse<FastifyReply>();
    if (error.code === 11000) {
      const campo = Object.keys(error.keyValue ?? {})[0];
      const etiqueta = campo ? ETIQUETAS[campo] ?? campo : 'dato';
      return reply.status(HttpStatus.CONFLICT).send({
        statusCode: HttpStatus.CONFLICT,
        error: 'Conflict',
        message: `Ya existe un registro con ese ${etiqueta}`,
      });
    }
    if (error instanceof MongooseError.CastError) {
      return reply.status(HttpStatus.BAD_REQUEST).send({
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        message: `El valor de "${error.path}" no es válido`,
      });
    }
    if (error instanceof MongooseError.ValidationError) {
      return reply.status(HttpStatus.BAD_REQUEST).send({
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'Bad Request',
        message: Object.values(error.errors).map((e) => e.message),
      });
    }
    this.logger.error(error.message, error.stack);
    return reply.status(HttpStatus.INTERNAL_SERVER_ERROR).send({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    });
  }
}

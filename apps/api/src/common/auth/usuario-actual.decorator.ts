import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UsuarioToken } from './roles';

export const UsuarioActual = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): UsuarioToken => ctx.switchToHttp().getRequest().user,
);

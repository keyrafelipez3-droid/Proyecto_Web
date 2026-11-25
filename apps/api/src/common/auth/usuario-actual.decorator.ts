import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UsuarioToken } from './roles';

/** Inyecta el usuario del token: @UsuarioActual() user: UsuarioToken */
export const UsuarioActual = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): UsuarioToken => ctx.switchToHttp().getRequest().user,
);

import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Contenido del access token (lo que firma issueTokens) */
export interface JwtPayload {
  sub: number; // id del usuario
  iat: number;
  exp: number;
}

/** Devuelve el payload que JwtAuthGuard dejó en req.user */
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): JwtPayload => ctx.switchToHttp().getRequest().user,
);

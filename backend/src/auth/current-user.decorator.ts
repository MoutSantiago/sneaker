import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Contenido del access token (lo que firma issueTokens) */
export interface JwtPayload {
  sub: number; // id del usuario
  iat: number;
  exp: number;
}

/** Devuelve el payload que JwtAuthGuard (o OptionalJwtAuthGuard) dejó en req.user.
 * Puede ser undefined cuando el endpoint es público y no viene token válido. */
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): JwtPayload | undefined =>
    ctx.switchToHttp().getRequest().user,
);

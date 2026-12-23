import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

/**
 * Guard opcional de autenticación JWT.
 *
 * Verifica el access token solo si viene presente en la petición. A diferencia
 * de {@link JwtAuthGuard}, este guard nunca rechaza la petición:
 *
 * - Si no hay header `Authorization`, deja pasar con `req.user = undefined`.
 * - Si el token es inválido o expirado, deja pasar con `req.user = undefined`.
 * - Si el token es válido, verifica la firma y expiración, y asigna el payload
 *   a `req.user`.
 *
 * Está diseñado para endpoints públicos que quieren leer al usuario
 * autenticado cuando existe, pero que no lo exigen. Úsalo junto con
 * {@link CurrentUser}.
 */
@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  /**
   * Ejecuta la lógica de autorización opcional.
   *
   * @param context - Contexto de ejecución de NestJS.
   * @returns Siempre `true` (nunca bloquea la petición).
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();

    const [type, token] = req.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token) {
      return true;
    }

    try {
      const payload = await this.jwt.verifyAsync<{ sub: number }>(token);
      (req as any).user = payload;
    } catch {
      // Token inválido o expirado: no bloqueamos, simplemente no hay usuario.
      (req as any).user = undefined;
    }

    return true;
  }
}

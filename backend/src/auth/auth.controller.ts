import { Controller, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService, REFRESH_TTL_MS } from './auth.service';

const REFRESH_COOKIE = 'refresh_token';

/**
 * Controlador para la autenticación en la aplicación
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  /**
   * Devuelve un nuevo access token
   *
   * @param req Request para la lectura de cookies
   * @param res Response para la escritura de cookies
   * @returns Token de acceso
   */
  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) throw new UnauthorizedException();

    try {
      const { accessToken, refreshToken } = await this.service.refresh(token);
      this.setRefreshCookie(res, refreshToken);
      return { token: accessToken };
    } catch (e) {
      this.clearRefreshCookie(res);
      throw e;
    }
  }

  /**
   * Guarda el refresh token en una cookie
   *
   * @param res Response para escritura de cookies
   * @param token Valor a guardar en la cookie
   */
  private setRefreshCookie(res: Response, token: string) {
    res.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/auth',
      maxAge: REFRESH_TTL_MS,
    });
  }

  /**
   * Elimina la cookie que guarda el refresh token
   *
   * @param res Response para escritura de cookies
   */
  private clearRefreshCookie(res: Response) {
    res.clearCookie(REFRESH_COOKIE, { path: '/auth' });
  }
}

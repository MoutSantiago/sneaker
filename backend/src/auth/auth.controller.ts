import {
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService, REFRESH_TTL_MS } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CurrentUser } from './current-user.decorator';
import type { JwtPayload } from './current-user.decorator';

const REFRESH_COOKIE = 'refresh_token';

/**
 * Controlador de autenticación.
 *
 * Expone el endpoint para renovar el access token usando el refresh token
 * almacenado en una cookie httpOnly. El login inicial (credenciales o Google)
 * y la emisión del primer par de tokens se delega en AuthService; este
 * controlador se encarga únicamente del flujo de refresh y de la gestión de
 * la cookie del refresh token.
 *
 * Endpoints:
 * - POST /auth/refresh: lee el refresh token de la cookie, pide un nuevo par
 *   de tokens al servicio y devuelve el access token en el cuerpo, actualizando
 *   la cookie del refresh token.
 * - POST /auth/logout: revoca la familia de tokens asociada al refresh token
 *   de la cookie y limpia la cookie del cliente. Devuelve 204 No Content.
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  /**
   * Renueva el access token usando el refresh token de la cookie.
   *
   * Flujo:
   * 1. Lee el refresh token de la cookie `refresh_token`.
   * 2. Si no hay cookie, lanza 401.
   * 3. Llama a `service.refresh(token)`, que valida el token, rota el access
   *   token y devuelve un nuevo par { accessToken, refreshToken }.
   * 4. Sobreescribe la cookie del refresh token con el nuevo valor.
   * 5. Devuelve el access token en el cuerpo ({ token: accessToken }).
   *
   * Si el servicio lanza un error (token inválido, expirado, revocado o posible
   * robo), se limpia la cookie y se propaga el error (401).
   *
   * @req Request de Express, para leer la cookie `refresh_token`
   * @res Response de Express, para escribir/limpiar la cookie
   * @returns Objeto con el access token renovado ({ token: string })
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
   * Cierra la sesión del usuario invalidando su refresh token.
   *
   * Flujo:
   * 1. Lee el refresh token de la cookie `refresh_token`.
   * 2. Si existe, llama a `service.logout(token)` para revocar toda la familia
   *    de tokens asociada (invalida todas las sesiones del usuario).
   * 3. Limpia la cookie del refresh token en el cliente, aunque no haya token.
   * 4. Devuelve 204 No Content.
   *
   * Si no hay cookie, simplemente se limpia (no-op seguro) y se devuelve 204.
   *
   * @req Request de Express, para leer la cookie `refresh_token`
   * @res Response de Express para limpiar la cookie
   * @returns 204 No Content (sin cuerpo)
   */
  @Post('logout')
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token: string = req.cookies?.[REFRESH_COOKIE];
    if (token) await this.service.logout(token);
    this.clearRefreshCookie(res);
  }

  /**
   * Obtiene los datos publicos del ususario que lo solicita.
   *
   * @param user Datos del usuario extraidos de del access token
   * @returns Datos publicos del usuario
   */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: JwtPayload) {
    return this.service.getMe(user.sub);
  }

  /**
   * Escribe el refresh token en una cookie httpOnly del cliente.
   *
   * Configuración de seguridad:
   * - `httpOnly: true`: no accesible desde JavaScript (protege contra XSS).
   * - `secure`: solo HTTPS en producción.
   * - `sameSite: 'strict'`: no se envía en peticiones de otros sitios (protege contra CSRF).
   * - `path: '/auth'`: solo se envía a rutas bajo /auth.
   * - `maxAge`: expira junto con el refresh token (7 días).
   *
   * @res Response de Express para escribir la cookie
   * @token Valor del refresh token a guardar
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
   * Elimina la cookie del refresh token del cliente.
   *
   * Se usa ante errores de autenticación (token inválido, revocado o posible
   * robo) para obligar al cliente a iniciar sesión de nuevo.
   *
   * @res Response de Express para limpiar la cookie
   */
  private clearRefreshCookie(res: Response) {
    res.clearCookie(REFRESH_COOKIE, { path: '/auth' });
  }
}

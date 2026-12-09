import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { session_token } from '../generated/prisma/client';

/**
 * Tiempo de vida del refresh token: 7 días (en milisegundos).
 */
export const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Servicio con las reglas de negocio de autenticación.
 *
 * Gestiona el ciclo de vida de los tokens de sesión (access + refresh):
 * - emite pares de tokens al iniciar sesión o refrescar,
 * - almacena el refresh token hasheado en la base de datos,
 * - rota el access token en cada uso del refresh,
 * - invalida familias de tokens enteras ante sospecha de robo,
 * - permite cerrar todas las sesiones de un usuario.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  /**
   * Hashea un token plano con SHA-256 para almacenarlo de forma segura en la BD.
   *
   * Nunca se guarda el token en texto plano; solo su hash, por lo que una
   * filtración de la tabla de sesiones no expone los refresh tokens reales.
   *
   * @param token Token plano a hashear
   * @returns Hash hexadecimal del token
   */
  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /**
   * Emite un par de access token + refresh token y guarda el refresh en la BD.
   *
   * Flujo:
   * 1. Genera un refresh token aleatorio (32 bytes, base64url).
   * 2. Almacena su hash asociado al usuario y a una familia de tokens, con
   *    expiración en 7 días.
   * 3. Firma el access token (JWT) con el ID del usuario como sujeto (`sub`),
   *    expiración corta (15 min).
   * 4. Devuelve ambos tokens.
   *
   * El parámetro `familyId` agrupa los access tokens de una misma sesión:
   * - Al iniciar sesión (sin `familyId`) se crea una familia nueva.
   *   - Al refrescar se reutiliza la familia existente, vinculando el nuevo
   *     access token a la misma sesión.
   *
   * @param userId ID del usuario al que pertenecen los tokens
   * @param familyId ID opcional de la familia de access tokens (por defecto, uno nuevo)
   * @returns Objeto con `accessToken` (JWT firmado) y `refreshToken` (plano, para enviarlo al cliente)
   */
  async issueTokens(userId: number, familyId: string = randomUUID()) {
    const refreshToken: string = randomBytes(32).toString('base64url');

    await this.prisma.session_token.create({
      data: {
        hash: this.hash(refreshToken),
        user_id: userId,
        family_id: familyId,
        expires_at: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });

    const accessToken: string = await this.jwt.signAsync({ sub: userId });
    return { accessToken, refreshToken };
  }

  /**
   * Invalida todos los refresh tokens de una familia de tokens.
   *
   * Se usa cuando se detecta posible robo de un refresh token: al revocar toda
   * la familia se obliga al usuario a iniciar sesión de nuevo en todos sus
   * dispositivos.
   *
   * Solo se marcan como revocados los tokens que aún no lo están
   * (`revoked_at: null`).
   *
   * @param familyId ID de la familia de tokens a invalidar
   */
  async revokeFamily(familyId: string) {
    await this.prisma.session_token.updateMany({
      where: { family_id: familyId, revoked_at: null },
      data: { revoked_at: new Date() },
    });
  }

  /**
   * Invalida todos los refresh tokens activos de un usuario.
   *
   * Casos de uso:
   * - "Cerrar sesión en todos los dispositivos".
   * - Tras un cambio de contraseña, para forzar reautenticación en todas las
   *   sesiones abiertas.
   *
   * Solo se marcan como revocados los tokens que aún no lo están
   * (`revoked_at: null`).
   *
   * @param userId ID del usuario cuyas sesiones se invalidarán
   */
  async revokeAllForUser(userId: number) {
    await this.prisma.session_token.updateMany({
      where: { user_id: userId, revoked_at: null },
      data: { revoked_at: new Date() },
    });
  }

  /**
   * Renueva el access token usando un refresh token (rotación de tokens).
   *
   * Flujo de seguridad:
   * 1. Busca el registro de sesión por el hash del refresh token recibido.
   * 2. Si no existe, ya fue revocado (logout) o expiró, lanza 401.
   * 3. Si el registro ya fue usado (`used_at` distinto de null), se interpreta
   *    como posible robo del refresh token: se revoca toda la familia y se
   *    lanza 401.
   * 4. Marca el registro como usado de forma atómica (`updateMany` con
   *    `used_at: null` en el `where`). Si dos requests concurrentes llegan, solo
   *    una logra marcarlo y la otra recibe 401 (revocando la familia).
   * 5. Emite un nuevo par de access + refresh tokens reutilizando la misma
   *    familia.
   *
   * Esta rotación de un solo uso evita que un refresh token robado se use más
   * de una vez: si el atacante lo usa, el usuario legítimo se entera al
   * fallarle su propio refresh, y la familia completa se invalida.
   *
   * @param refreshToken Refresh token plano del cliente
   * @returns Nuevo par de { accessToken, refreshToken }
   * @throws UnauthorizedException si el token es inválido, expirado, revocado o ya usado
   */
  async refresh(refreshToken: string) {
    const record: session_token | null = await this.prisma.session_token.findUnique({
      where: { hash: this.hash(refreshToken) },
    });

    // No existe, fue revocado (logout) o expiró
    if (!record || record.revoked_at || record.expires_at < new Date()) {
      throw new UnauthorizedException();
    }

    // Ya se había usado: posible robo, se revoca toda la familia
    if (record.used_at) {
      await this.revokeFamily(record.family_id);
      throw new UnauthorizedException();
    }

    // Marcado atómico: si dos requests llegan a la vez, solo una gana
    const { count }: { count: number } = await this.prisma.session_token.updateMany({
      where: { hash: record.hash, used_at: null },
      data: { used_at: new Date() },
    });
    if (count === 0) {
      await this.revokeFamily(record.family_id);
      throw new UnauthorizedException();
    }

    return this.issueTokens(record.user_id, record.family_id);
  }

  /**
   * Cierra la sesión del usuario revocando su familia de tokens.
   *
   * Busca el registro de sesión por el hash del refresh token recibido y, si
   * existe, invalida todos los refresh tokens de esa misma familia mediante
   * {@link revokeFamily}. Esto obliga al usuario a iniciar sesión de nuevo en
   * todos sus dispositivos.
   *
   * Si el token no existe (ya fue revocado, expiró o nunca existió), no se
   * hace nada y no se lanza error.
   *
   * @param refreshToken Refresh token plano del cliente
   */
  async logout(refreshToken: string) {
    const record: session_token | null = await this.prisma.session_token.findUnique({
      where: { hash: this.hash(refreshToken) },
    });
    if (record) await this.revokeFamily(record.family_id);
  }

  /**
   * Retorna los datos publicos del usuario solicitado.
   *
   * @param userId Id del usuario.
   * @returns Datos publicos del usuario.
   */
  async getMe(userId: number) {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        admin: true,
      },
    });

    if (!user) throw new UnauthorizedException();
    return user;
  }
}

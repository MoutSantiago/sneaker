import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { session_token } from '../generated/prisma/client';

export const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 días

/**
 * Servicio con las reglas de nogocio relacionadas con la autenticación en la aplicación
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  /**
   * Hashea un token para guardarlo en la base de datos
   *
   * @param token Token a hashear
   * @returns Hash del token
   */
  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /**
   * Emite access + refresh. Lo usan login, login con Google y refresh
   * Sin familyId (login) se crea una familia nueva; en refresh se reutiliza
   *
   * @param userId Id del usuario
   * @param familyId Id de la familia de acces tokens
   * @returns Los tokens creados, tanto el acces como el refresh
   */
  async issueTokens(userId: number, familyId: string = randomUUID()) {
    const refreshToken = randomBytes(32).toString('base64url');

    await this.prisma.session_token.create({
      data: {
        hash: this.hash(refreshToken),
        user_id: userId,
        falimi_id: familyId,
        expires_at: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });

    const accessToken = await this.jwt.signAsync({ sub: userId });
    return { accessToken, refreshToken };
  }

  /**
   * Invalida todos los tokens pertenecientes a una familia
   *
   * @param familyId Id de una familia de tokens
   */
  async revokeFamily(familyId: string) {
    await this.prisma.session_token.updateMany({
      where: { family_id: familyId, revoked_at: null },
      data: { revoked_at: new Date() },
    });
  }

  /**
   * Invalida todos los tokens de un usuario
   *
   * Para "cerrar todas las sesiones" o tras cambiar la contraseña
   *
   * @param userId Id del usuario
   */
  async revokeAllForUser(userId: number) {
    await this.prisma.session_token.updateMany({
      where: { user_id: userId, revoked_at: null },
      data: { revoked_at: new Date() },
    });
  }

  /**
   * Refrezca el acces token utilizando el refresh token.
   *
   * Cada access token tiene un solo uso, despues del cual se invalida para evitar robo de cuantas cediante el uso de tokens antiguos, al utilizar un token es preciso crear uno nuevo valido para la siguiente autenticación.
   *
   * @param refreshToken Refresh token del usuario
   * @returns El refresh token y el access token renovado.
   */
  async refresh(refreshToken: string) {
    const record: session_token = await this.prisma.session_token.findUnique({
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
    const { count } = await this.prisma.session_token.updateMany({
      where: { hash: record.hash, used_at: null },
      data: { used_at: new Date() },
    });
    if (count === 0) {
      await this.revokeFamily(record.family_id);
      throw new UnauthorizedException();
    }

    return this.issueTokens(record.user_id, record.family_id);
  }
}

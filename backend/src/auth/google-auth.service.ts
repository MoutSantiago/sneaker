import {
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createHash,
  createPublicKey,
  createVerify,
  randomBytes,
} from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

const STATE_TTL_MS = 10 * 60 * 1000;
const JWKS_TTL_MS = 24 * 60 * 60 * 1000;

interface StoredState {
  codeVerifier: string;
  expiresAt: number;
}

interface GoogleTokenResponse {
  access_token: string;
  id_token: string;
  expires_in: number;
}

interface GoogleIdTokenPayload {
  sub: string;
  email: string;
  email_verified?: boolean;
  name?: string;
  aud?: string;
  iss?: string;
  exp?: number;
}

function base64urlEncode(input: Buffer | string): string {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return buffer.toString('base64url');
}

function base64urlDecode(input: string): Buffer {
  let str = input.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4 !== 0) str += '=';
  return Buffer.from(str, 'base64');
}

@Injectable()
export class GoogleAuthService {
  private readonly logger = new Logger(GoogleAuthService.name);
  private jwksCache:
    | { keys: { kid: string; kty: string; n: string; e: string }[]; fetchedAt: number }
    | null = null;
  private stateStore = new Map<string, StoredState>();

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  private requireEnv(key: string): string {
    const value = this.config.get<string>(key);
    if (!value) {
      throw new Error(`${key} no está configurado en las variables de entorno`);
    }
    return value;
  }

  private getClientId(): string {
    return this.requireEnv('GOOGLE_CLIENT_ID');
  }

  private getClientSecret(): string {
    return this.requireEnv('GOOGLE_CLIENT_SECRET');
  }

  private getRedirectUri(): string {
    return this.requireEnv('GOOGLE_REDIRECT_URI');
  }

  /**
   * Genera el estado (state) y el verificador de código PKCE, los almacena
   * temporalmente y devuelve la URL de autorización de Google.
   */
  getAuthorizationUrl(): { url: string; state: string } {
    const state = base64urlEncode(randomBytes(32));
    const codeVerifier = base64urlEncode(randomBytes(32));
    const codeChallenge = base64urlEncode(
      createHash('sha256').update(codeVerifier).digest(),
    );

    this.stateStore.set(state, {
      codeVerifier,
      expiresAt: Date.now() + STATE_TTL_MS,
    });

    const params = new URLSearchParams({
      client_id: this.getClientId(),
      redirect_uri: this.getRedirectUri(),
      response_type: 'code',
      scope: 'openid email profile',
      state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      access_type: 'offline',
      prompt: 'consent',
    });

    return {
      url: `${GOOGLE_AUTH_URL}?${params.toString()}`,
      state,
    };
  }

  private cleanupStore(): void {
    const now = Date.now();
    for (const [key, value] of this.stateStore.entries()) {
      if (value.expiresAt < now) this.stateStore.delete(key);
    }
  }

  /**
   * Procesa el callback de Google:
   * 1. Valida el state (un solo uso).
   * 2. Canjea el código por tokens de Google.
   * 3. Valida la firma del ID token con las JWKS públicas de Google.
   * 4. Busca o crea el usuario (sin duplicar por correo).
   * 5. Emite el par de tokens de sesión (access + refresh).
   */
  async handleCallback(code: string, state: string) {
    this.cleanupStore();

    const stored = this.stateStore.get(state);
    if (!stored) {
      throw new UnauthorizedException('State inválido o expirado');
    }
    this.stateStore.delete(state);

    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: this.getClientId(),
        client_secret: this.getClientSecret(),
        redirect_uri: this.getRedirectUri(),
        grant_type: 'authorization_code',
        code_verifier: stored.codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      this.logger.error('Error canjeando código de autorización de Google');
      throw new UnauthorizedException('No se pudo canjear el código de autorización');
    }

    const tokens: GoogleTokenResponse = await tokenRes.json();
    if (!tokens.id_token) {
      throw new UnauthorizedException('Google no devolvió un ID token');
    }

    const payload = await this.verifyIdToken(tokens.id_token);
    const email = payload.email;
    if (!email) {
      throw new UnauthorizedException('El ID token no contiene correo electrónico');
    }

    let user = await this.prisma.users.findUnique({ where: { email } });
    if (!user) {
      user = await this.prisma.users.create({
        data: {
          email,
          name: payload.name ?? email,
          google_sub: payload.sub,
          email_verified: payload.email_verified ?? false,
        },
      });
    } else if (!user.google_sub) {
      user = await this.prisma.users.update({
        where: { id: user.id },
        data: {
          google_sub: payload.sub,
          email_verified:
            payload.email_verified ?? user.email_verified,
        },
      });
    }

    return this.authService.issueTokens(user.id);
  }

  private async verifyIdToken(idToken: string): Promise<GoogleIdTokenPayload> {
    const [headerB64, payloadB64, sigB64] = idToken.split('.');
    if (!headerB64 || !payloadB64 || !sigB64) {
      throw new UnauthorizedException('ID token malformado');
    }

    const header = JSON.parse(
      base64urlDecode(headerB64).toString('utf8'),
    ) as { alg?: string; kid?: string; typ?: string };
    const payload: GoogleIdTokenPayload = JSON.parse(
      base64urlDecode(payloadB64).toString('utf8'),
    );

    if (payload.exp && payload.exp * 1000 < Date.now()) {
      throw new UnauthorizedException('ID token expirado');
    }

    const validIssuers = [
      'https://accounts.google.com',
      'https://accounts.google.com',
    ];
    if (!validIssuers.includes(payload.iss ?? '')) {
      throw new UnauthorizedException('Emisor del ID token no válido');
    }

    if (payload.aud !== this.getClientId()) {
      throw new UnauthorizedException('Audience del ID token no válido');
    }

    const jwks = await this.getJwks();
    const jwk = jwks.keys.find((k) => k.kid === header.kid);
    if (!jwk) {
      throw new UnauthorizedException(
        'No se encontró la clave pública para verificar el ID token',
      );
    }

    const publicKey = createPublicKey({
      key: {
        kty: jwk.kty,
        n: base64urlDecode(jwk.n),
        e: base64urlDecode(jwk.e),
      } as any,
      format: 'jwk' as any,
    } as any);

    const signingInput = `${headerB64}.${payloadB64}`;
    const signature = base64urlDecode(sigB64);

    const verified = createVerify('RSA-SHA256')
      .update(signingInput)
      .verify(publicKey, signature);

    if (!verified) {
      throw new UnauthorizedException('Firma del ID token inválida');
    }

    return payload;
  }

  private async getJwks() {
    const now = Date.now();
    if (
      this.jwksCache &&
      now - this.jwksCache.fetchedAt < JWKS_TTL_MS
    ) {
      return this.jwksCache;
    }

    const res = await fetch(GOOGLE_JWKS_URL);
    if (!res.ok) {
      throw new Error('No se pudieron obtener las JWKS de Google');
    }
    const jwks = await res.json();
    this.jwksCache = {
      keys: jwks.keys as { kid: string; kty: string; n: string; e: string }[],
      fetchedAt: now,
    };
    return this.jwksCache;
  }
}

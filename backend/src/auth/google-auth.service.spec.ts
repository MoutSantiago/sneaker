import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleAuthService } from './google-auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

const mockPrismaService = {
  users: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
} as any;

const mockAuthService = {
  issueTokens: jest.fn(),
} as any;

const mockConfigService = {
  get: jest.fn((key: string) => {
    const env: Record<string, string> = {
      GOOGLE_CLIENT_ID: 'test-client-id',
      GOOGLE_CLIENT_SECRET: 'test-client-secret',
      GOOGLE_REDIRECT_URI: 'http://localhost:3005/auth/google/callback',
    };
    return env[key];
  }),
} as any;

function base64urlEncode(input: Buffer | string): string {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return buffer.toString('base64url');
}

function randomBytes(size: number): Buffer {
  return require('crypto').randomBytes(size);
}

function buildIdToken(payload: Record<string, unknown>): string {
  const header = base64urlEncode(
    JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: 'test-kid' }),
  );
  const payloadB64 = base64urlEncode(JSON.stringify(payload));
  return `${header}.${payloadB64}.firmabase64`;
}

describe('GoogleAuthService', () => {
  let service: GoogleAuthService;
  let fetchMock: jest.SpyInstance;
  let createVerifyMock: jest.SpyInstance;
  let createPublicKeyMock: jest.SpyInstance;

  const validState = base64urlEncode(randomBytes(32));
  const validCodeVerifier = base64urlEncode(randomBytes(32));

  beforeEach(async () => {
    jest.clearAllMocks();

    mockPrismaService.users.findUnique.mockResolvedValue(null);
    mockPrismaService.users.create.mockResolvedValue({
      id: 1,
      email: 'usuario@test.com',
      name: 'Usuario Test',
      google_sub: 'google-sub-123',
    });
    mockAuthService.issueTokens.mockResolvedValue({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });

    // Insertar un state válido en el store de la instancia
    (service as any)?.stateStore?.set?.(validState, {
      codeVerifier: validCodeVerifier,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        GoogleAuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = moduleRef.get<GoogleAuthService>(GoogleAuthService);
    // Re-insertar el state en la instancia recién creada
    (service as any).stateStore.set(validState, {
      codeVerifier: validCodeVerifier,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    fetchMock = jest.spyOn(globalThis, 'fetch');
    createVerifyMock = jest.spyOn(require('crypto'), 'createVerify') as unknown as jest.SpyInstance;
    createPublicKeyMock = jest.spyOn(require('crypto'), 'createPublicKey') as unknown as jest.SpyInstance;

    createPublicKeyMock.mockReturnValue({} as any);
    createVerifyMock.mockReturnValue({
      update: jest.fn().mockReturnThis(),
      verify: jest.fn().mockReturnValue(true),
    } as any);
  });

  afterEach(() => {
    fetchMock.mockRestore();
    createVerifyMock.mockRestore();
    createPublicKeyMock.mockRestore();
  });

  describe('getAuthorizationUrl', () => {
    it('should return a Google authorization URL with state and PKCE challenge', () => {
      const { url, state } = service.getAuthorizationUrl();

      expect(url).toContain('https://accounts.google.com/o/oauth2/v2/auth');
      expect(url).toContain('client_id=test-client-id');
      expect(url).toContain('response_type=code');
      expect(url).toContain('scope=openid+email+profile');
      expect(url).toContain(`state=${state}`);
      expect(url).toContain('code_challenge_method=S256');
      expect(url).toContain('code_challenge=');
      expect(state.length).toBeGreaterThan(0);
    });
  });

  describe('handleCallback', () => {
    it('should throw 401 when state is invalid or missing', async () => {
      await expect(
        service.handleCallback('some-code', 'invalid-state'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should exchange code, verify id token, create user and issue tokens', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id_token: buildIdToken({
            sub: 'google-sub-123',
            email: 'usuario@test.com',
            name: 'Usuario Test',
            email_verified: true,
            aud: 'test-client-id',
            iss: 'https://accounts.google.com',
            exp: Math.floor(Date.now() / 1000) + 3600,
          }),
        }),
      } as any);

      // Segunda llamada a fetch: JWKS
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ keys: [{ kid: 'test-kid', kty: 'RSA', n: 'x', e: 'AQAB' }] }),
      } as any);

      const result = await service.handleCallback('auth-code-123', validState);

      expect(fetchMock).toHaveBeenCalledWith(
        'https://oauth2.googleapis.com/token',
        expect.objectContaining({
          method: 'POST',
          body: expect.anything(),
        }),
      );
      const callBody: URLSearchParams = fetchMock.mock.calls[0][1]?.body;
      expect(callBody.toString()).toContain('code=auth-code-123');
      expect(callBody.toString()).toContain(
        `code_verifier=${validCodeVerifier}`,
      );
      expect(mockPrismaService.users.findUnique).toHaveBeenCalledWith({
        where: { email: 'usuario@test.com' },
      });
      expect(mockPrismaService.users.create).toHaveBeenCalledWith({
        data: {
          email: 'usuario@test.com',
          name: 'Usuario Test',
          google_sub: 'google-sub-123',
          email_verified: true,
        },
      });
      expect(mockAuthService.issueTokens).toHaveBeenCalledWith(1);
      expect(result).toEqual({ accessToken: 'access-token', refreshToken: 'refresh-token' });
    });

    it('should not create a duplicate user when email already exists', async () => {
      const existingUser = {
        id: 7,
        email: 'usuario@test.com',
        name: 'Usuario Existente',
        google_sub: null,
      };
      mockPrismaService.users.findUnique.mockResolvedValue(existingUser);
      mockPrismaService.users.update.mockResolvedValue(existingUser);

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id_token: buildIdToken({
            sub: 'google-sub-123',
            email: 'usuario@test.com',
            name: 'Usuario Test',
            aud: 'test-client-id',
            iss: 'https://accounts.google.com',
            exp: Math.floor(Date.now() / 1000) + 3600,
          }),
        }),
      } as any);
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ keys: [{ kid: 'test-kid', kty: 'RSA', n: 'x', e: 'AQAB' }] }),
      } as any);

      await service.handleCallback('auth-code-123', validState);

      expect(mockPrismaService.users.create).not.toHaveBeenCalled();
      expect(mockPrismaService.users.update).toHaveBeenCalledWith({
        where: { id: 7 },
        data: expect.objectContaining({ google_sub: 'google-sub-123' }),
      });
    });

    it('should throw 401 when Google token exchange fails', async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 400,
      } as any);

      await expect(
        service.handleCallback('bad-code', validState),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw 401 when ID token signature is invalid', async () => {
      createVerifyMock.mockReturnValue({
        update: jest.fn().mockReturnThis(),
        verify: jest.fn().mockReturnValue(false),
      } as any);

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id_token: buildIdToken({
            sub: 'google-sub-123',
            email: 'usuario@test.com',
            aud: 'test-client-id',
            iss: 'https://accounts.google.com',
            exp: Math.floor(Date.now() / 1000) + 3600,
          }),
        }),
      } as any);
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ keys: [{ kid: 'test-kid', kty: 'RSA', n: 'x', e: 'AQAB' }] }),
      } as any);

      await expect(
        service.handleCallback('auth-code-123', validState),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});

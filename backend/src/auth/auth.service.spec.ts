import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { session_token } from '../generated/prisma/client';

// Mockear PrismaService para evitar cargar el cliente real de Prisma
// (que fallaba en este entorno porque faltaban archivos .js generados).
jest.mock('../prisma/prisma.service');

const mockSessionTokenCreate = jest.fn();
const mockSessionTokenFindUnique = jest.fn();
const mockSessionTokenUpdateMany = jest.fn();

const mockPrismaService = {
  session_token: {
    create: mockSessionTokenCreate,
    findUnique: mockSessionTokenFindUnique,
    updateMany: mockSessionTokenUpdateMany,
  },
} as unknown as PrismaService;

const mockJwtService = {
  signAsync: jest.fn(),
} as unknown as JwtService;

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockSessionTokenCreate.mockResolvedValue(undefined);
    mockSessionTokenUpdateMany.mockResolvedValue({ count: 1 });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('issueTokens', () => {
    it('should create a session token and sign an access token', async () => {
      const userId = 42;
      const familyId = 'family-test-123';
      const fakeRefresh = 'mocked-refresh-token';
      const fakeHash = 'mocked-hash';
      const fakeAccess = 'mocked-access-jwt';

      const randomBytesSpy = jest
        .spyOn(require('crypto'), 'randomBytes')
        .mockReturnValue(Buffer.from('mocked-bytes'));
      const randomUUIDSpy = jest
        .spyOn(require('crypto'), 'randomUUID')
        .mockReturnValue(familyId);
      const createHashSpy = jest
        .spyOn(require('crypto'), 'createHash')
        .mockReturnValue({
          update: jest.fn().mockReturnThis(),
          digest: jest.fn().mockReturnValue(fakeHash),
        } as unknown as ReturnType<typeof createHash>);

      mockJwtService.signAsync.mockResolvedValue(fakeAccess);

      const result = await service.issueTokens(userId);

      expect(mockSessionTokenCreate).toHaveBeenCalledWith({
        data: {
          hash: fakeHash,
          user_id: userId,
          family_id: familyId,
          expires_at: expect.any(Date),
        },
      });
      expect(mockJwtService.signAsync).toHaveBeenCalledWith({ sub: userId });
      expect(result).toEqual({
        accessToken: fakeAccess,
        refreshToken: expect.any(String),
      });

      randomBytesSpy.mockRestore();
      randomUUIDSpy.mockRestore();
      createHashSpy.mockRestore();
    });

    it('should reuse the provided familyId when passed', async () => {
      const userId = 1;
      const familyId = 'existing-family';
      const fakeHash = 'hash';
      const fakeAccess = 'access';

      jest
        .spyOn(require('crypto'), 'randomBytes')
        .mockReturnValue(Buffer.from('x'));
      jest.spyOn(require('crypto'), 'randomUUID').mockReturnValue('ignored');
      jest
        .spyOn(require('crypto'), 'createHash')
        .mockReturnValue({
          update: jest.fn().mockReturnThis(),
          digest: jest.fn().mockReturnValue(fakeHash),
        } as unknown as ReturnType<typeof createHash>);
      mockJwtService.signAsync.mockResolvedValue(fakeAccess);

      await service.issueTokens(userId, familyId);

      expect(mockSessionTokenCreate).toHaveBeenCalledWith({
        data: {
          hash: fakeHash,
          user_id: userId,
          family_id: familyId,
          expires_at: expect.any(Date),
        },
      });

      jest.restoreAllMocks();
    });
  });

  describe('revokeFamily', () => {
    it('should mark all tokens of a family as revoked', async () => {
      const familyId = 'family-1';

      await service.revokeFamily(familyId);

      expect(mockSessionTokenUpdateMany).toHaveBeenCalledWith({
        where: { family_id: familyId, revoked_at: null },
        data: { revoked_at: expect.any(Date) },
      });
    });
  });

  describe('revokeAllForUser', () => {
    it('should mark all tokens of a user as revoked', async () => {
      const userId = 7;

      await service.revokeAllForUser(userId);

      expect(mockSessionTokenUpdateMany).toHaveBeenCalledWith({
        where: { user_id: userId, revoked_at: null },
        data: { revoked_at: expect.any(Date) },
      });
    });
  });

  describe('refresh', () => {
    const validRecord: session_token = {
      hash: 'some-hash',
      user_id: 1,
      family_id: 'family-1',
      created_at: new Date(),
      expires_at: new Date(Date.now() + 1000 * 60 * 60), // 1 hora en el futuro
      used_at: null,
      revoked_at: null,
    };

    beforeEach(() => {
      mockJwtService.signAsync.mockResolvedValue('access-token');
      mockSessionTokenCreate.mockResolvedValue(undefined);
    });

    it('should rotate the token and return a new pair', async () => {
      mockSessionTokenFindUnique.mockResolvedValue(validRecord);

      const result = await service.refresh('valid-refresh-token');

      expect(mockSessionTokenFindUnique).toHaveBeenCalledWith({
        where: { hash: expect.any(String) },
      });
      // updateMany marca el token como usado
      expect(mockSessionTokenUpdateMany).toHaveBeenCalledWith({
        where: { hash: validRecord.hash, used_at: null },
        data: { used_at: expect.any(Date) },
      });
      // issueTokens se llama con el usuario y la familia del registro
      expect(mockSessionTokenCreate).toHaveBeenCalledWith({
        data: {
          hash: expect.any(String),
          user_id: validRecord.user_id,
          family_id: validRecord.family_id,
          expires_at: expect.any(Date),
        },
      });
      expect(result).toEqual({ accessToken: 'access-token', refreshToken: expect.any(String) });
    });

    it('should throw 401 if the token does not exist', async () => {
      mockSessionTokenFindUnique.mockResolvedValue(null);

      await expect(service.refresh('unknown-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw 401 if the token was revoked', async () => {
      mockSessionTokenFindUnique.mockResolvedValue({
        ...validRecord,
        revoked_at: new Date(),
      });

      await expect(service.refresh('revoked-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw 401 if the token expired', async () => {
      mockSessionTokenFindUnique.mockResolvedValue({
        ...validRecord,
        expires_at: new Date(Date.now() - 1000), // ayer
      });

      await expect(service.refresh('expired-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should revoke the family and throw 401 if the token was already used', async () => {
      mockSessionTokenFindUnique.mockResolvedValue({
        ...validRecord,
        used_at: new Date(),
      });

      await expect(service.refresh('used-token')).rejects.toThrow(
        UnauthorizedException,
      );

      expect(mockSessionTokenUpdateMany).toHaveBeenCalledWith({
        where: { family_id: validRecord.family_id, revoked_at: null },
        data: { revoked_at: expect.any(Date) },
      });
    });

    it('should revoke the family and throw 401 on concurrent refresh (count === 0)', async () => {
      mockSessionTokenFindUnique.mockResolvedValue(validRecord);
      // La primera llamada a updateMany (marcar como usado) devuelve count 0:
      // otra request ya lo marcó, así que revocamos la familia y lanzamos 401.
      mockSessionTokenUpdateMany.mockResolvedValue({ count: 0 });

      await expect(service.refresh('concurrent-token')).rejects.toThrow(
        UnauthorizedException,
      );

      expect(mockSessionTokenUpdateMany).toHaveBeenLastCalledWith({
        where: { family_id: validRecord.family_id, revoked_at: null },
        data: { revoked_at: expect.any(Date) },
      });
    });
  });

  describe('logout', () => {
    it('should revoke the family when the token exists', async () => {
      mockSessionTokenFindUnique.mockResolvedValue({
        hash: 'hash',
        user_id: 1,
        family_id: 'family-logout',
        created_at: new Date(),
        expires_at: new Date(),
        used_at: null,
        revoked_at: null,
      });

      await service.logout('some-token');

      expect(mockSessionTokenFindUnique).toHaveBeenCalledWith({
        where: { hash: expect.any(String) },
      });
      expect(mockSessionTokenUpdateMany).toHaveBeenCalledWith({
        where: { family_id: 'family-logout', revoked_at: null },
        data: { revoked_at: expect.any(Date) },
      });
    });

    it('should do nothing when the token does not exist', async () => {
      mockSessionTokenFindUnique.mockResolvedValue(null);

      await service.logout('unknown-token');

      expect(mockSessionTokenUpdateMany).not.toHaveBeenCalled();
    });
  });

  describe('getMe', () => {
    const mockUser = {
      id: 1,
      email: 'user@example.com',
      name: 'Usuario Ejemplo',
      admin: false,
    };

    beforeEach(() => {
      mockPrismaService.users = {
        findUnique: jest.fn(),
      } as any;
    });

    it('should return public user data when user exists', async () => {
      const userId = 1;
      mockPrismaService.users.findUnique.mockResolvedValue(mockUser);

      const result = await service.getMe(userId);

      expect(mockPrismaService.users.findUnique).toHaveBeenCalledWith({
        where: { id: userId },
        select: { id: true, email: true, name: true, admin: true },
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw 401 when user does not exist', async () => {
      const userId = 999;
      mockPrismaService.users.findUnique.mockResolvedValue(null);

      await expect(service.getMe(userId)).rejects.toThrow(UnauthorizedException);
    });
  });
});

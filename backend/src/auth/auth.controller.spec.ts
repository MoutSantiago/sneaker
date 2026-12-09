import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

// Mockear PrismaService para evitar cargar el cliente real de Prisma
// (que fallaba en este entorno porque faltaban archivos .js generados).
jest.mock('../prisma/prisma.service');

const mockAuthService = {
  refresh: jest.fn(),
  logout: jest.fn(),
} as unknown as AuthService;

const mockResponse = {
  cookie: jest.fn(),
  clearCookie: jest.fn(),
} as unknown as Response;

const mockRequest = (cookies: Record<string, string | undefined>) =>
  ({ cookies } as unknown as Request);

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  describe('POST /auth/refresh', () => {
    it('should return a new access token and set the refresh cookie', async () => {
      const refreshToken = 'valid-refresh';
      const accessToken = 'new-access-token';
      const newRefreshToken = 'new-refresh-token';

      mockAuthService.refresh.mockResolvedValue({
        accessToken,
        refreshToken: newRefreshToken,
      });

      const req = mockRequest({ refresh_token: refreshToken });

      const result = await controller.refresh(req, mockResponse);

      expect(mockAuthService.refresh).toHaveBeenCalledWith(refreshToken);
      expect(mockResponse.cookie).toHaveBeenCalledWith(
        'refresh_token',
        newRefreshToken,
        expect.objectContaining({
          httpOnly: true,
          sameSite: 'strict',
          path: '/auth',
        }),
      );
      expect(result).toEqual({ token: accessToken });
    });

    it('should throw 401 when there is no refresh cookie', async () => {
      const req = mockRequest({});

      await expect(controller.refresh(req, mockResponse)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(mockAuthService.refresh).not.toHaveBeenCalled();
      expect(mockResponse.cookie).not.toHaveBeenCalled();
    });

    it('should clear the cookie and propagate the error when the service fails', async () => {
      const refreshToken = 'bad-token';
      const error = new UnauthorizedException();

      mockAuthService.refresh.mockRejectedValue(error);

      const req = mockRequest({ refresh_token: refreshToken });

      await expect(controller.refresh(req, mockResponse)).rejects.toThrow(
        UnauthorizedException,
      );

      expect(mockResponse.clearCookie).toHaveBeenCalledWith('refresh_token', {
        path: '/auth',
      });
    });
  });

  describe('POST /auth/logout', () => {
    it('should revoke the family and clear the cookie when a token exists', async () => {
      const refreshToken = 'valid-refresh';
      mockAuthService.logout.mockResolvedValue(undefined);

      const req = mockRequest({ refresh_token: refreshToken });

      const result = await controller.logout(req, mockResponse);

      expect(mockAuthService.logout).toHaveBeenCalledWith(refreshToken);
      expect(mockResponse.clearCookie).toHaveBeenCalledWith('refresh_token', {
        path: '/auth',
      });
      expect(result).toBeUndefined();
    });

    it('should clear the cookie and return 204 when there is no token', async () => {
      mockAuthService.logout.mockResolvedValue(undefined);

      const req = mockRequest({});

      const result = await controller.logout(req, mockResponse);

      expect(mockAuthService.logout).not.toHaveBeenCalled();
      expect(mockResponse.clearCookie).toHaveBeenCalledWith('refresh_token', {
        path: '/auth',
      });
      expect(result).toBeUndefined();
    });
  });
});

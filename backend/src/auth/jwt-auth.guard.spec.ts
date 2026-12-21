import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';

const mockJwtService = {
  verifyAsync: jest.fn(),
} as any;

const mockContext = (headers: Record<string, string | undefined>): ExecutionContext => {
  const req = { headers } as any;
  return {
    switchToHttp: () => ({
      getRequest: () => req,
    }),
  } as unknown as ExecutionContext;
};

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new JwtAuthGuard(mockJwtService);
  });

  describe('sin header Authorization', () => {
    it('debe lanzar UnauthorizedException', async () => {
      const context = mockContext({});

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
      expect(mockJwtService.verifyAsync).not.toHaveBeenCalled();
    });
  });

  describe('con header Authorization malformado', () => {
    it('debe lanzar UnauthorizedException cuando el tipo no es Bearer', async () => {
      const context = mockContext({ authorization: 'Basic abc123' });

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
      expect(mockJwtService.verifyAsync).not.toHaveBeenCalled();
    });

    it('debe lanzar UnauthorizedException cuando el header está vacío', async () => {
      const context = mockContext({ authorization: '' });

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
      expect(mockJwtService.verifyAsync).not.toHaveBeenCalled();
    });
  });

  describe('con token inválido o expirado', () => {
    it('debe lanzar UnauthorizedException si verifyAsync rechaza', async () => {
      mockJwtService.verifyAsync.mockRejectedValue(new UnauthorizedException());

      const context = mockContext({ authorization: 'Bearer token-invalido' });

      await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
      expect(mockJwtService.verifyAsync).toHaveBeenCalledWith('token-invalido');
    });
  });

  describe('con token válido', () => {
    it('debe asignar el payload a req.user y retornar true', async () => {
      const payload = { sub: 42, iat: 1000, exp: 2000 };
      mockJwtService.verifyAsync.mockResolvedValue(payload);

      const context = mockContext({ authorization: 'Bearer token-valido' });
      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(mockJwtService.verifyAsync).toHaveBeenCalledWith('token-valido');
      expect((context.switchToHttp() as any).getRequest().user).toEqual(payload);
    });
  });
});

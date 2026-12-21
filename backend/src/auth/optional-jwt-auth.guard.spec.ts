import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { OptionalJwtAuthGuard } from './optional-jwt-auth.guard';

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

describe('OptionalJwtAuthGuard', () => {
  let guard: OptionalJwtAuthGuard;

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new OptionalJwtAuthGuard(mockJwtService);
  });

  describe('sin header Authorization', () => {
    it('debe dejar pasar la petición y dejar req.user undefined', async () => {
      const context = mockContext({});
      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(mockJwtService.verifyAsync).not.toHaveBeenCalled();
      expect((context.switchToHttp() as any).getRequest().user).toBeUndefined();
    });
  });

  describe('con header Authorization malformado', () => {
    it('debe dejar pasar cuando el tipo no es Bearer', async () => {
      const context = mockContext({ authorization: 'Basic abc123' });
      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(mockJwtService.verifyAsync).not.toHaveBeenCalled();
    });

    it('debe dejar pasar cuando el header está vacío', async () => {
      const context = mockContext({ authorization: '' });
      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(mockJwtService.verifyAsync).not.toHaveBeenCalled();
    });
  });

  describe('con token inválido o expirado', () => {
    it('debe dejar pasar y dejar req.user undefined si verifyAsync rechaza', async () => {
      mockJwtService.verifyAsync.mockRejectedValue(new UnauthorizedException());

      const context = mockContext({ authorization: 'Bearer token-invalido' });
      const result = await guard.canActivate(context);

      expect(result).toBe(true);
      expect(mockJwtService.verifyAsync).toHaveBeenCalledWith('token-invalido');
      expect((context.switchToHttp() as any).getRequest().user).toBeUndefined();
    });
  });

  describe('con token válido', () => {
    it('debe dejar pasar y asignar el payload a req.user', async () => {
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

import { Test, TestingModule } from '@nestjs/testing';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';

// Mockear JwtAuthGuard para evitar resolver JwtService en el módulo de prueba
jest.mock('../auth/jwt-auth.guard', () => ({
  JwtAuthGuard: jest.fn(),
}));

/**
 * Pruebas de CartController.
 * Valida que el controlador se instancie y que exista el manejador de la ruta.
 */
describe('CartController', () => {
  let controller: CartController;
  let module: TestingModule;

  const mockService = {
    addProduct: jest.fn(),
    shipment: jest.fn(),
  };

  beforeEach(async () => {
    module = await Test.createTestingModule({
      controllers: [CartController],
      providers: [
        {
          provide: CartService,
          useValue: mockService,
        },
      ],
    }).compile();

    controller = module.get<CartController>(CartController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should have an add method', () => {
    expect(typeof controller.add).toBe('function');
  });

  it('should have a shipment method', () => {
    expect(typeof controller.shipment).toBe('function');
  });

  it('should call service.shipment with the user id and return its result', async () => {
    const userId = 1;
    const expected = { shipment: 20000 };
    mockService.shipment.mockResolvedValue(expected);

    const result = await controller.shipment({ sub: userId } as any);

    expect(mockService.shipment).toHaveBeenCalledWith(userId);
    expect(result).toEqual(expected);
  });
});

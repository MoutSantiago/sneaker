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
    removeProduct: jest.fn(),
    deleteProduct: jest.fn(),
    emptyCart: jest.fn(),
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

  it('should have a remove method', () => {
    expect(typeof controller.remove).toBe('function');
  });

  it('should have a delete method', () => {
    expect(typeof controller.delete).toBe('function');
  });

  it('should have an empty method', () => {
    expect(typeof controller.empty).toBe('function');
  });

  it('should call service.removeProduct with variant id and user id', async () => {
    const variantId = 10;
    const userId = 1;
    mockService.removeProduct.mockResolvedValue(undefined);

    const result = await controller.remove(variantId, { sub: userId } as any);

    expect(mockService.removeProduct).toHaveBeenCalledWith(variantId, userId);
    expect(result).toBeUndefined();
  });

  it('should call service.deleteProduct with variant id and user id', async () => {
    const variantId = 10;
    const userId = 1;
    mockService.deleteProduct.mockResolvedValue(undefined);

    const result = await controller.delete(variantId, { sub: userId } as any);

    expect(mockService.deleteProduct).toHaveBeenCalledWith(variantId, userId);
    expect(result).toBeUndefined();
  });

  it('should call service.emptyCart with cart id and user id', async () => {
    const cartId = 5;
    const userId = 1;
    mockService.emptyCart.mockResolvedValue(undefined);

    const result = await controller.empty(cartId, { sub: userId } as any);

    expect(mockService.emptyCart).toHaveBeenCalledWith(cartId, userId);
    expect(result).toBeUndefined();
  });
});

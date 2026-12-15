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

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CartController],
      providers: [
        {
          provide: CartService,
          useValue: { addProduct: jest.fn() },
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
});

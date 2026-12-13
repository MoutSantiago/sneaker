import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CartService } from './cart.service';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Mock de PrismaService con solo los métodos que usa CartService.
 * $transaction recibe un callback y lo ejecuta pasando un tx mockeado.
 */
jest.mock('../prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

const mockTx = {
  $queryRaw: jest.fn(),
  product_variant: {
    findUnique: jest.fn(),
  },
  cart: {
    upsert: jest.fn(),
  },
  cart_item: {
    findUnique: jest.fn(),
    aggregate: jest.fn(),
    upsert: jest.fn(),
  },
};

const mockPrismaService = {
  $transaction: jest.fn(async (callback: any) => callback(mockTx)),
  ...mockTx,
} as any;

describe('CartService', () => {
  let service: CartService;

  const variantId = 10;
  const userId = 1;

  const variant = {
    id: variantId,
    stock: 5,
    product: { price: 100 },
  };

  const cart = { id: 1, user_id: userId };

  beforeEach(async () => {
    jest.clearAllMocks();

    mockTx.$queryRaw.mockResolvedValue([]);
    mockTx.product_variant.findUnique.mockResolvedValue(variant);
    mockTx.cart.upsert.mockResolvedValue(cart);
    mockTx.cart_item.findUnique.mockResolvedValue(null);
    mockTx.cart_item.aggregate.mockResolvedValue({ _sum: { quantity: null } });
    mockTx.cart_item.upsert.mockResolvedValue({
      cart_id: cart.id,
      product_variant_id: variantId,
      quantity: 1,
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<CartService>(CartService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('addProduct', () => {
    it('should add a product to the cart when variant exists and stock is available', async () => {
      const result = await service.addProduct(variantId, userId);

      expect(mockPrismaService.$transaction).toHaveBeenCalled();
      expect(mockTx.product_variant.findUnique).toHaveBeenCalledWith({
        where: { id: variantId },
        include: { product: true },
      });
      expect(mockTx.cart_item.upsert).toHaveBeenCalled();
      expect(result.quantity).toBe(1);
    });

    it('should throw NotFoundException when the variant does not exist', async () => {
      mockTx.product_variant.findUnique.mockResolvedValue(null);

      await expect(service.addProduct(variantId, userId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.addProduct(variantId, userId)).rejects.toThrow(
        `Variante con id ${variantId} no encontrado.`,
      );
    });

    it('should throw ConflictException when there is no stock available', async () => {
      // Ya hay 5 unidades reservadas de otros carritos, igual al stock
      mockTx.cart_item.aggregate.mockResolvedValue({ _sum: { quantity: 5 } });

      await expect(service.addProduct(variantId, userId)).rejects.toThrow(
        ConflictException,
      );
      await expect(service.addProduct(variantId, userId)).rejects.toThrow(
        'No hay stock disponible',
      );
    });

    it('should increase quantity when the item already exists in the cart', async () => {
      const futureDate = new Date(Date.now() + 100000);
      mockTx.cart_item.findUnique.mockResolvedValue({
        cart_id: cart.id,
        product_variant_id: variantId,
        quantity: 2,
        reserve_expiration_date: futureDate,
      });

      const result = await service.addProduct(variantId, userId);

      expect(mockTx.cart_item.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({ quantity: 3 }),
        }),
      );
      expect(result.quantity).toBe(1);
    });
  });
});

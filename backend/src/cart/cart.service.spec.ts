import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CartService } from './cart.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { StockAvailabilityService } from '../common/stock-availability.service';
import { ProductsService } from '../products/products.service';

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
    findUnique: jest.fn(),
  },
  cart_item: {
    findUnique: jest.fn(),
    aggregate: jest.fn(),
    upsert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    deleteMany: jest.fn(),
  },
};

const mockStorageService = {
  publicUrl: jest.fn(),
};

const mockStockAvailabilityService = {
  getAvailableStocks: jest.fn(),
};

const mockProductsService = {
  getPromotionForProduct: jest.fn().mockResolvedValue(undefined),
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

  const variantWithImage = {
    id: variantId,
    stock: 5,
    color: 'black',
    size: 42,
    product_id: 1,
    priority: 1,
    image_id: 1,
    product: {
      id: 1,
      brand_id: 1,
      has_category: [],
      has_tag: [],
      product_use: [],
    },
    image: {
      id: 1,
      object_key: 'products/a.webp',
      width: 600,
      height: 400,
    },
  };

  const cartWithItem = {
    id: 1,
    user_id: userId,
    total_price: 200.5,
    cart_item: [
      {
        cart_id: 1,
        product_variant_id: variantId,
        quantity: 2,
        unit_price: 100.25,
        reserve_date: null,
        reserve_expiration_date: null,
        product_variant: variantWithImage,
      },
    ],
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    mockTx.$queryRaw.mockResolvedValue([]);
    mockTx.product_variant.findUnique.mockResolvedValue(variant);
    mockTx.cart.upsert.mockResolvedValue(cart);
    mockTx.cart.findUnique.mockResolvedValue(cart);
    mockTx.cart_item.findUnique.mockResolvedValue(null);
    mockTx.cart_item.aggregate.mockResolvedValue({ _sum: { quantity: null } });
    mockTx.cart_item.upsert.mockResolvedValue({
      cart_id: cart.id,
      product_variant_id: variantId,
      quantity: 1,
    });
    mockTx.cart_item.update.mockResolvedValue({
      cart_id: cart.id,
      product_variant_id: variantId,
      quantity: 1,
    });
    mockTx.cart_item.delete.mockResolvedValue({
      cart_id: cart.id,
      product_variant_id: variantId,
      quantity: 1,
    });
    mockTx.cart_item.deleteMany.mockResolvedValue({ count: 1 });

    mockStorageService.publicUrl.mockImplementation(
      (key: string) => `https://storage.example.com/${key}`,
    );
    mockStockAvailabilityService.getAvailableStocks.mockResolvedValue(new Map([[variantId, 3]]));

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CartService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: StorageService, useValue: mockStorageService },
        { provide: StockAvailabilityService, useValue: mockStockAvailabilityService },
        { provide: ProductsService, useValue: mockProductsService },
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

      await expect(service.addProduct(variantId, userId)).rejects.toThrow(NotFoundException);
      await expect(service.addProduct(variantId, userId)).rejects.toThrow(
        `Variante con id ${variantId} no encontrado.`,
      );
    });

    it('should throw ConflictException when there is no stock available', async () => {
      // Ya hay 5 unidades reservadas de otros carritos, igual al stock
      mockTx.cart_item.aggregate.mockResolvedValue({ _sum: { quantity: 5 } });

      await expect(service.addProduct(variantId, userId)).rejects.toThrow(ConflictException);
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

  describe('removeProduct', () => {
    const itemInCart = {
      cart_id: cart.id,
      product_variant_id: variantId,
      quantity: 2,
      reserve_expiration_date: null,
    };

    beforeEach(() => {
      mockTx.cart.upsert.mockResolvedValue(cart);
      mockTx.cart_item.findUnique.mockResolvedValue(itemInCart);
    });

    it('should decrease quantity by 1 when quantity is greater than 1', async () => {
      const result = await service.removeProduct(variantId, userId);

      expect(mockTx.cart.upsert).toHaveBeenCalledWith({
        where: { user_id: userId },
        update: {},
        create: { user_id: userId },
      });
      expect(mockTx.cart_item.findUnique).toHaveBeenCalledWith({
        where: { cart_id_product_variant_id: { cart_id: cart.id, product_variant_id: variantId } },
      });
      expect(mockTx.cart_item.update).toHaveBeenCalledWith({
        where: { cart_id_product_variant_id: { cart_id: cart.id, product_variant_id: variantId } },
        data: { quantity: 1 },
      });
      expect(mockTx.cart_item.delete).not.toHaveBeenCalled();
      expect(result.quantity).toBe(1);
    });

    it('should delete the item completely when quantity is 1', async () => {
      mockTx.cart_item.findUnique.mockResolvedValue({ ...itemInCart, quantity: 1 });

      const result = await service.removeProduct(variantId, userId);

      expect(mockTx.cart_item.delete).toHaveBeenCalledWith({
        where: { cart_id_product_variant_id: { cart_id: cart.id, product_variant_id: variantId } },
      });
      expect(mockTx.cart_item.update).not.toHaveBeenCalled();
      expect(result.quantity).toBe(1);
    });

    it('should throw NotFoundException when the item is not in the cart', async () => {
      mockTx.cart_item.findUnique.mockResolvedValue(null);

      await expect(service.removeProduct(variantId, userId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteProduct', () => {
    const itemInCart = {
      cart_id: cart.id,
      product_variant_id: variantId,
      quantity: 5,
    };

    beforeEach(() => {
      mockTx.cart.upsert.mockResolvedValue(cart);
      mockTx.cart_item.findUnique.mockResolvedValue(itemInCart);
    });

    it('should delete the item regardless of quantity', async () => {
      const result = await service.deleteProduct(variantId, userId);

      expect(mockTx.cart.upsert).toHaveBeenCalledWith({
        where: { user_id: userId },
        update: {},
        create: { user_id: userId },
      });
      expect(mockTx.cart_item.findUnique).toHaveBeenCalledWith({
        where: { cart_id_product_variant_id: { cart_id: cart.id, product_variant_id: variantId } },
      });
      expect(mockTx.cart_item.delete).toHaveBeenCalledWith({
        where: { cart_id_product_variant_id: { cart_id: cart.id, product_variant_id: variantId } },
      });
      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when the item is not in the cart', async () => {
      mockTx.cart_item.findUnique.mockResolvedValue(null);

      await expect(service.deleteProduct(variantId, userId)).rejects.toThrow(NotFoundException);
    });
  });

  describe('emptyCart', () => {
    it('should delete all items of the cart when it belongs to the user', async () => {
      mockTx.cart.upsert.mockResolvedValue({ ...cart, id: 99 });

      const result = await service.emptyCart(userId);

      expect(mockTx.cart.upsert).toHaveBeenCalledWith({
        where: { user_id: userId },
        update: {},
        create: { user_id: userId },
      });
      expect(mockTx.cart_item.deleteMany).toHaveBeenCalledWith({ where: { cart_id: 99 } });
      expect(result).toEqual({ count: 1 });
    });

    it('should create the cart automatically when it does not exist', async () => {
      mockTx.cart.upsert.mockResolvedValue({ id: 1, user_id: userId });

      await service.emptyCart(userId);

      expect(mockTx.cart.upsert).toHaveBeenCalledWith({
        where: { user_id: userId },
        update: {},
        create: { user_id: userId },
      });
      expect(mockTx.cart_item.deleteMany).toHaveBeenCalledWith({ where: { cart_id: 1 } });
    });
  });

  describe('getCart', () => {
    beforeEach(() => {
      mockTx.cart.upsert.mockResolvedValue(cartWithItem);
    });

    it('should return the cart with items, available stock and total price', async () => {
      const result = await service.getCart(userId);

      expect(mockTx.cart.upsert).toHaveBeenCalledWith({
        where: { user_id: userId },
        update: {},
        create: { user_id: userId },
        include: {
          cart_item: {
            include: {
              product_variant: {
                include: {
                  image: true,
                  product: {
                    include: {
                      has_category: { include: { category: true } },
                      has_tag: { include: { tag: true } },
                      product_use: { include: { usage: true } },
                    },
                  },
                },
              },
            },
          },
        },
      });
      expect(mockStockAvailabilityService.getAvailableStocks).toHaveBeenCalledWith([variantId]);
      expect(mockStorageService.publicUrl).toHaveBeenCalledWith('products/a.webp');

      expect(result.id).toBe(1);
      expect(result.items).toHaveLength(1);
      expect(result.items[0]).toMatchObject({
        id: variantId,
        quantity: 2,
        unit_price: 100.25,
        stock: 3,
        image: {
          width: 600,
          height: 400,
          url: 'https://storage.example.com/products/a.webp',
        },
      });
      expect(result.total_price).toBe(200.5);
    });

    it('should use variant stock when no available stock is returned for a variant', async () => {
      mockStockAvailabilityService.getAvailableStocks.mockResolvedValue(new Map());

      const result = await service.getCart(userId);

      expect(result.items[0].stock).toBe(5);
    });

    it('should convert Decimal total_price and unit_price to number', async () => {
      const cartWithDecimal = {
        ...cartWithItem,
        total_price: { toString: () => '200.00' } as any,
        cart_item: [
          {
            ...cartWithItem.cart_item[0],
            unit_price: { toString: () => '100.00' } as any,
          },
        ],
      };
      mockTx.cart.upsert.mockResolvedValue(cartWithDecimal);

      const result = await service.getCart(userId);

      expect(result.total_price).toBe(200);
      expect(result.items[0].unit_price).toBe(100);
    });

    it('should handle variant without image', async () => {
      const cartWithoutImage = {
        ...cartWithItem,
        cart_item: [
          {
            ...cartWithItem.cart_item[0],
            product_variant: { ...variantWithImage, image: null },
          },
        ],
      };
      mockTx.cart.upsert.mockResolvedValue(cartWithoutImage);

      const result = await service.getCart(userId);

      expect(result.items[0].image).toBeUndefined();
      expect(mockStorageService.publicUrl).not.toHaveBeenCalled();
    });

    it('should return empty items array when cart has no items', async () => {
      const emptyCart = { ...cartWithItem, cart_item: [], total_price: 0 };
      mockTx.cart.upsert.mockResolvedValue(emptyCart);
      mockStockAvailabilityService.getAvailableStocks.mockResolvedValue(new Map());

      const result = await service.getCart(userId);

      expect(result.items).toEqual([]);
      expect(result.total_price).toBe(0);
    });

    it('should add sale_price and sale_percentage to cart items when there is an active promotion', async () => {
      mockProductsService.getPromotionForProduct.mockResolvedValueOnce({
        sale_price: 80,
        sale_percentage: 20,
      });

      const result = await service.getCart(userId);

      expect(result.items[0].sale_price).toBe(80);
      expect(result.items[0].sale_percentage).toBe(20);
      expect(mockProductsService.getPromotionForProduct).toHaveBeenCalledWith(
        cartWithItem.cart_item[0].product_variant.product,
      );
    });

    it('should not add sale fields to cart items when there is no active promotion', async () => {
      mockProductsService.getPromotionForProduct.mockResolvedValueOnce(undefined);

      const result = await service.getCart(userId);

      expect(result.items[0].sale_price).toBeUndefined();
      expect(result.items[0].sale_percentage).toBeUndefined();
    });
  });

  describe('shipment', () => {
    it('should return free shipping when cart total >= 200000', async () => {
      mockTx.cart.findUnique.mockResolvedValue({ total_price: { toNumber: () => 250000 } });

      const result = await service.shipment(userId);

      expect(mockTx.cart.findUnique).toHaveBeenCalledWith({
        where: { user_id: userId },
        select: { total_price: true },
      });
      expect(result).toEqual({ shipment: 0 });
    });

    it('should return BASE_SHIPMENT when cart total < 200000', async () => {
      mockTx.cart.findUnique.mockResolvedValue({ total_price: { toNumber: () => 150000 } });

      const result = await service.shipment(userId);

      expect(result).toEqual({ shipment: 20000 });
    });

    it('should return BASE_SHIPMENT when cart total is exactly 199999.99', async () => {
      mockTx.cart.findUnique.mockResolvedValue({ total_price: { toNumber: () => 199999.99 } });

      const result = await service.shipment(userId);

      expect(result).toEqual({ shipment: 20000 });
    });

    it('should return free shipping when cart total is exactly 200000', async () => {
      mockTx.cart.findUnique.mockResolvedValue({ total_price: { toNumber: () => 200000 } });

      const result = await service.shipment(userId);

      expect(result).toEqual({ shipment: 0 });
    });

    it('should return BASE_SHIPMENT when cart does not exist', async () => {
      mockTx.cart.findUnique.mockResolvedValue(null);

      const result = await service.shipment(userId);

      expect(result).toEqual({ shipment: 20000 });
    });
  });
});

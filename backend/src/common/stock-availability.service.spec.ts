import { Test, TestingModule } from '@nestjs/testing';
import { StockAvailabilityService } from './stock-availability.service';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Mock de PrismaService con solo las consultas que usa StockAvailabilityService.
 */
const mockPrisma = {
  product_variant: {
    findMany: jest.fn(),
  },
  cart_item: {
    groupBy: jest.fn(),
  },
} as any;

describe('StockAvailabilityService', () => {
  let service: StockAvailabilityService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [StockAvailabilityService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();

    service = module.get<StockAvailabilityService>(StockAvailabilityService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return an empty map when no variant ids are given', async () => {
    const result = await service.getAvailableStocks([]);
    expect(result).toEqual(new Map());
    expect(mockPrisma.product_variant.findMany).not.toHaveBeenCalled();
    expect(mockPrisma.cart_item.groupBy).not.toHaveBeenCalled();
  });

  it('should return stock unchanged when there are no active reservations', async () => {
    mockPrisma.product_variant.findMany.mockResolvedValue([
      { id: 1, stock: 10 },
      { id: 2, stock: 5 },
    ]);
    mockPrisma.cart_item.groupBy.mockResolvedValue([]);

    const result = await service.getAvailableStocks([1, 2]);

    expect(result.get(1)).toBe(10);
    expect(result.get(2)).toBe(5);
    expect(mockPrisma.cart_item.groupBy).toHaveBeenCalledWith({
      by: ['product_variant_id'],
      where: {
        product_variant_id: { in: [1, 2] },
        reserve_expiration_date: { gt: expect.any(Date) },
      },
      _sum: { quantity: true },
    });
  });

  it('should discount active reservations from stock', async () => {
    mockPrisma.product_variant.findMany.mockResolvedValue([{ id: 1, stock: 10 }]);
    mockPrisma.cart_item.groupBy.mockResolvedValue([
      { product_variant_id: 1, _sum: { quantity: 3 } },
    ]);

    const result = await service.getAvailableStocks([1]);

    expect(result.get(1)).toBe(7);
  });

  it('should ignore variants without stock row', async () => {
    mockPrisma.product_variant.findMany.mockResolvedValue([]);
    mockPrisma.cart_item.groupBy.mockResolvedValue([
      { product_variant_id: 9, _sum: { quantity: 3 } },
    ]);

    const result = await service.getAvailableStocks([9]);

    expect(result.has(9)).toBe(false);
  });
});

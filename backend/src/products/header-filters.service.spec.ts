import { Test, TestingModule } from '@nestjs/testing';
import { HeaderFiltersService } from './header-filters.service';
import { PrismaService } from '../prisma/prisma.service';
import { product_type } from '../generated/prisma/enums';

jest.mock('../prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

/** Mock de PrismaService: no se usa una base de datos real. */
const mockPrisma = {
  brand: { findMany: jest.fn() },
  category: { findMany: jest.fn() },
  usage: { findMany: jest.fn() },
  product_variant: { findMany: jest.fn() },
  $transaction: jest.fn(),
};

describe('HeaderFiltersService', () => {
  let service: HeaderFiltersService;

  const sizeRows = [{ size: { toString: () => '40' } }, { size: { toString: () => '42.5' } }];
  const colorRows = [{ color: 'black' }, { color: 'white' }];

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [HeaderFiltersService, { provide: PrismaService, useValue: mockPrisma }],
    }).compile();

    service = module.get<HeaderFiltersService>(HeaderFiltersService);
  });

  describe('getColors', () => {
    it('should return sizes as numbers and the distinct colors', async () => {
      mockPrisma.$transaction.mockResolvedValue([sizeRows, colorRows]);

      const result = await service.getColors();

      expect(result).toEqual({ sizes: [40, 42.5], colors: ['black', 'white'] });
    });

    it('should return empty lists when there are no variants', async () => {
      mockPrisma.$transaction.mockResolvedValue([[], []]);

      const result = await service.getColors();

      expect(result).toEqual({ sizes: [], colors: [] });
    });
  });

  describe('getHeaderFilters', () => {
    it('should return every filter group using a single transaction', async () => {
      const brands = [{ id: 1, name: 'Nike' }];
      const categories = [{ id: 2, name: 'Urbano' }];
      const usages = [{ id: 3, name: 'Running' }];
      mockPrisma.$transaction.mockResolvedValue([brands, categories, sizeRows, colorRows, usages]);

      const result = await service.getHeaderFilters();

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockPrisma.brand.findMany).toHaveBeenCalledWith({
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      });
      expect(result).toEqual({
        categories,
        productTypes: Object.values(product_type),
        brands,
        sizes: [40, 42.5],
        colors: ['black', 'white'],
        usages,
      });
    });

    it('should still list the product types when the database is empty', async () => {
      mockPrisma.$transaction.mockResolvedValue([[], [], [], [], []]);

      const result = await service.getHeaderFilters();

      expect(result).toEqual({
        categories: [],
        productTypes: Object.values(product_type),
        brands: [],
        sizes: [],
        colors: [],
        usages: [],
      });
    });
  });
});

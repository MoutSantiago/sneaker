import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { VariantService } from './variant.service';
import { CatalogService } from './catalog.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { StockAvailabilityService } from '../common/stock-availability.service';
import { ProductsQueryDto } from './dto/products-query.dto';

jest.mock('../generated/prisma/client', () => ({}));
jest.mock('../generated/prisma/models', () => ({}));
jest.mock('../prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));
jest.mock('../storage/storage.service', () => ({
  StorageService: jest.fn(),
}));
jest.mock('../common/stock-availability.service', () => ({
  StockAvailabilityService: jest.fn(),
}));

import { product, product_variant } from '../generated/prisma/client';

/** Mock de PrismaService: no se usa una base de datos real. */
const mockPrisma = {
  product: { findUnique: jest.fn() },
  product_variant: { findMany: jest.fn() },
  sale: { findFirst: jest.fn(), findMany: jest.fn() },
  cart_item: { findMany: jest.fn() },
};

/** Mock de StorageService: evita acceder al bucket real. */
const mockStorage = {
  publicUrl: jest.fn(),
};

/** Mock de StockAvailabilityService: por defecto conserva el stock de la BD. */
const mockStockAvailability = {
  getAvailableStocks: jest.fn(),
};

describe('VariantService', () => {
  let service: VariantService;

  const baseProduct: product = {
    id: 1,
    model: 'Air Max 90',
    description: 'Zapatilla clásica',
    brand_id: 1,
    price: { toString: () => '120.0' } as product['price'],
    type: 'SHOE',
    material: 'cuero',
  };

  const baseVariant: product_variant = {
    id: 1,
    product_id: 1,
    size: { toString: () => '42' } as product_variant['size'],
    color: 'white',
    stock: 10,
    priority: 3,
    image_id: null,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockStockAvailability.getAvailableStocks.mockResolvedValue(new Map());
    mockPrisma.sale.findMany.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VariantService,
        CatalogService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: StorageService, useValue: mockStorage },
        { provide: StockAvailabilityService, useValue: mockStockAvailability },
      ],
    }).compile();

    service = module.get<VariantService>(VariantService);
  });

  describe('getManyVariants', () => {
    const variantsWithProduct = [
      { ...baseVariant, product: baseProduct },
      { ...baseVariant, id: 2, product_id: 2, product: { ...baseProduct, id: 2 } },
    ];

    it('should return variants filtered by priority > 0 with product included', async () => {
      mockPrisma.product_variant.findMany.mockResolvedValue(variantsWithProduct);

      const result = await service.getManyVariants({});

      expect(mockPrisma.product_variant.findMany).toHaveBeenCalledWith({
        where: {
          product: {},
          priority: { gt: 0 },
        },
        include: {
          product: {
            include: {
              has_category: { include: { category: true } },
              has_tag: { include: { tag: true } },
              product_use: { include: { usage: true } },
            },
          },
          image: true,
        },
      });
      expect(result.data).toHaveLength(2);
    });

    it('should filter variants by brand, size and color via buildProductVariantFilters', async () => {
      const query: ProductsQueryDto = { brand: 'nike', size: '42', color: 'white' };
      mockPrisma.product_variant.findMany.mockResolvedValue([variantsWithProduct[0]]);

      await service.getManyVariants(query);

      expect(mockPrisma.product_variant.findMany).toHaveBeenCalledWith({
        where: {
          product: {
            brand: { name: { contains: 'nike', mode: 'insensitive' } },
          },
          size: '42',
          color: { equals: 'white' },
          priority: { gt: 0 },
        },
        include: {
          product: {
            include: {
              has_category: { include: { category: true } },
              has_tag: { include: { tag: true } },
              product_use: { include: { usage: true } },
            },
          },
          image: true,
        },
      });
    });

    it('should filter variants by type through product relation', async () => {
      const query: ProductsQueryDto = { type: 'SHOE' };
      mockPrisma.product_variant.findMany.mockResolvedValue([variantsWithProduct[0]]);

      await service.getManyVariants(query);

      expect(mockPrisma.product_variant.findMany).toHaveBeenCalledWith({
        where: {
          product: {
            type: 'SHOE',
          },
          priority: { gt: 0 },
        },
        include: {
          product: {
            include: {
              has_category: { include: { category: true } },
              has_tag: { include: { tag: true } },
              product_use: { include: { usage: true } },
            },
          },
          image: true,
        },
      });
    });

    it('should filter variants by usage through product relation', async () => {
      const query: ProductsQueryDto = { usage: 'running' };
      mockPrisma.product_variant.findMany.mockResolvedValue([variantsWithProduct[0]]);

      await service.getManyVariants(query);

      expect(mockPrisma.product_variant.findMany).toHaveBeenCalledWith({
        where: {
          product: {
            product_use: {
              some: {
                usage: {
                  name: { contains: 'running', mode: 'insensitive' },
                },
              },
            },
          },
          priority: { gt: 0 },
        },
        include: {
          product: {
            include: {
              has_category: { include: { category: true } },
              has_tag: { include: { tag: true } },
              product_use: { include: { usage: true } },
            },
          },
          image: true,
        },
      });
    });

    it('should select at most one variant per product', async () => {
      // Dos variantes del mismo producto, una del otro
      const variants = [
        { ...baseVariant, id: 1, product_id: 1, product: baseProduct },
        { ...baseVariant, id: 2, product_id: 1, product: baseProduct }, // mismo product_id
        { ...baseVariant, id: 3, product_id: 2, product: { ...baseProduct, id: 2 } },
      ];
      mockPrisma.product_variant.findMany.mockResolvedValue(variants);

      const result = await service.getManyVariants({});

      const productIds = result.data.map((v) => v.product_id);
      expect(productIds).toEqual([expect.any(Number), expect.any(Number)]);
      expect(new Set(productIds).size).toBe(productIds.length);
    });

    it('should paginate selected variants', async () => {
      const variants = Array.from({ length: 25 }, (_, i) => ({
        ...baseVariant,
        id: i + 1,
        product_id: i + 1,
        product: { ...baseProduct, id: i + 1 },
      }));
      mockPrisma.product_variant.findMany.mockResolvedValue(variants);

      const result = await service.getManyVariants({ page: 2, limit: 10 });

      expect(result.pagination.total).toBe(25);
      expect(result.pagination.page).toBe(2);
      expect(result.pagination.limit).toBe(10);
      expect(result.pagination.totalPages).toBe(3);
      expect(result.data).toHaveLength(10);
    });

    it('should return empty data when no variants match filters', async () => {
      mockPrisma.product_variant.findMany.mockResolvedValue([]);

      const result = await service.getManyVariants({ brand: 'inexistente' });

      expect(result.data).toEqual([]);
      expect(result.pagination.total).toBe(0);
      expect(result.pagination.totalPages).toBe(0);
    });

    it('should drop variants with zero available stock', async () => {
      const variants = [
        {
          ...baseVariant,
          id: 1,
          stock: 10,
          product_id: 1,
          product: baseProduct,
        },
        {
          ...baseVariant,
          id: 2,
          stock: 10,
          product_id: 2,
          product: { ...baseProduct, id: 2 },
        },
      ];
      mockPrisma.product_variant.findMany.mockResolvedValue(variants);
      mockStockAvailability.getAvailableStocks.mockResolvedValue(
        new Map([
          [1, 0],
          [2, 5],
        ]),
      );

      const result = await service.getManyVariants({});

      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe(2);
      expect(result.data[0].stock).toBe(5);
    });

    it('should return the available stock instead of the db stock', async () => {
      const variants = [
        {
          ...baseVariant,
          id: 1,
          stock: 10,
          product_id: 1,
          product: baseProduct,
        },
      ];
      mockPrisma.product_variant.findMany.mockResolvedValue(variants);
      mockStockAvailability.getAvailableStocks.mockResolvedValue(new Map([[1, 4]]));

      const result = await service.getManyVariants({});

      expect(result.data[0].stock).toBe(4);
    });

    it('should add sale_price and sale_percentage when there is an active promotion', async () => {
      const variant = {
        ...baseVariant,
        id: 1,
        product_id: 1,
        product: {
          ...baseProduct,
          brand_id: 1,
          has_category: [],
          has_tag: [],
          product_use: [],
        },
      };
      mockPrisma.product_variant.findMany.mockResolvedValue([variant]);
      mockPrisma.sale.findMany.mockResolvedValue([{ discount_percentage: 30 }]);

      const result = await service.getManyVariants({});

      expect(result.data[0].sale_price).toBe(84);
      expect(result.data[0].sale_percentage).toBe(30);
    });

    it('should not add sale fields when there is no active promotion', async () => {
      const variant = {
        ...baseVariant,
        id: 1,
        product_id: 1,
        product: {
          ...baseProduct,
          brand_id: 1,
          has_category: [],
          has_tag: [],
          product_use: [],
        },
      };
      mockPrisma.product_variant.findMany.mockResolvedValue([variant]);
      mockPrisma.sale.findMany.mockResolvedValue([]);

      const result = await service.getManyVariants({});

      expect(result.data[0].sale_price).toBeUndefined();
      expect(result.data[0].sale_percentage).toBeUndefined();
    });
  });

  describe('getSimilarVariants', () => {
    it('should return variants of similar products based on shared attributes', async () => {
      const sourceProduct = {
        id: 1,
        model: 'Air Max 90',
        type: 'SHOE',
        material: 'Cuero',
        brand_id: 1,
        has_category: [{ category_id: 10 }],
        has_tag: [{ tag_id: 20 }],
        product_use: [{ usage_id: 30 }],
      };
      const similarVariants = [
        {
          id: 100,
          product_id: 2,
          size: { toString: () => '42' } as product_variant['size'],
          color: 'white',
          stock: 10,
          priority: 3,
          image_id: null,
          product: {
            id: 2,
            model: 'Nike Runner',
            type: 'SHOE',
            material: 'Cuero',
            brand_id: 1,
            has_category: [],
            has_tag: [],
            product_use: [],
          },
          image: null,
        },
      ];
      mockPrisma.product.findUnique.mockResolvedValue(sourceProduct);
      mockPrisma.product_variant.findMany
        .mockResolvedValueOnce(similarVariants)
        .mockResolvedValueOnce([
          { product_id: 2, color: 'white' },
          { product_id: 2, color: 'black' },
        ]);

      const result = await service.getSimilarVariants(1, 10);

      expect(mockPrisma.product.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          brand: true,
          has_category: { include: { category: true } },
          has_tag: { include: { tag: true } },
          product_use: { include: { usage: true } },
        },
      });
      expect(mockPrisma.product_variant.findMany).toHaveBeenCalledWith({
        where: {
          product: {
            id: { not: 1 },
            OR: [
              { type: 'SHOE' },
              { brand_id: 1 },
              { material: 'Cuero' },
              { has_category: { some: { category_id: { in: [10] } } } },
              { has_tag: { some: { tag_id: { in: [20] } } } },
              { product_use: { some: { usage_id: { in: [30] } } } },
            ],
          },
          priority: { gt: 0 },
        },
        include: {
          product: {
            include: {
              has_category: true,
              has_tag: true,
              product_use: true,
            },
          },
          image: true,
        },
      });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].product_id).toBe(2);
      expect(result.colors).toEqual([]);
      expect(result.pagination.total).toBe(1);
    });

    it('should throw NotFoundException when source product does not exist', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      await expect(service.getSimilarVariants(999, 10)).rejects.toThrow(NotFoundException);
      await expect(service.getSimilarVariants(999)).rejects.toThrow(
        'Product with id 999 not found.',
      );
    });

    it('should drop variants with zero available stock', async () => {
      const sourceProduct = {
        id: 1,
        model: 'Air Max 90',
        type: 'SHOE',
        material: 'Cuero',
        brand_id: 1,
        has_category: [],
        has_tag: [],
        product_use: [],
      };
      const variants = [
        {
          id: 100,
          product_id: 2,
          size: { toString: () => '42' } as product_variant['size'],
          color: 'white',
          stock: 10,
          priority: 3,
          image_id: null,
          product: {
            id: 2,
            type: 'SHOE',
            material: 'Cuero',
            brand_id: 1,
            has_category: [],
            has_tag: [],
            product_use: [],
          },
          image: null,
        },
      ];
      mockPrisma.product.findUnique.mockResolvedValue(sourceProduct);
      mockPrisma.product_variant.findMany
        .mockResolvedValueOnce(variants)
        .mockResolvedValueOnce([{ product_id: 2, color: 'white' }]);

      mockStockAvailability.getAvailableStocks.mockResolvedValue(new Map([[100, 0]]));

      const result = await service.getSimilarVariants(1, 10);

      expect(result.data).toHaveLength(0);
    });
  });
});

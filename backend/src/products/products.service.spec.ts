import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ProductsService } from './products.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { ProductsQueryDto } from './dto/products-query.dto';
import { SearchProductsQueryDto } from './dto/search-products-query.dto';

// Mock de los módulos generados de Prisma para evitar cargar el cliente real
// (usa imports .js con moduleFormat cjs que Jest no resuelve en este entorno).
jest.mock('../generated/prisma/client', () => ({}));
jest.mock('../generated/prisma/models', () => ({}));
jest.mock('../prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));
jest.mock('../storage/storage.service', () => ({
  StorageService: jest.fn(),
}));

import { product, product_variant } from '../generated/prisma/client';

/**
 * Mock de PrismaService. No se usa una base de datos real.
 * Cada test puede redefinir los valores de retorno de los métodos mock.
 */
const mockPrisma = {
  product: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    count: jest.fn(),
  },
  product_variant: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
  $transaction: jest.fn(),
};

/**
 * Mock de StorageService. Permite controlar la URL pública que se devuelve
 * para cada imagen sin acceder al bucket real.
 */
const mockStorage = {
  upload: jest.fn(),
  delete: jest.fn(),
  publicUrl: jest.fn(),
};

describe('ProductsService', () => {
  let service: ProductsService;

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
    color: 'blanco',
    stock: 10,
    priority: 3,
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: StorageService, useValue: mockStorage },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  describe('getMany', () => {
    const defaultQuery: ProductsQueryDto = {};

    // getMany devuelve cada producto con sus variantes visibles (y la imagen de cada una).
    const baseProductWithVariants = { ...baseProduct, product_variant: [] };

    // Include que getMany debe enviarle a Prisma para obtener las imágenes.
    const expectedInclude = {
      product_variant: {
        where: { priority: { gt: 0 } },
        orderBy: { priority: 'desc' },
        include: { image: true },
      },
    };

    it('should return products with pagination when no filters are applied', async () => {
      const products = [baseProductWithVariants];
      mockPrisma.product.findMany.mockResolvedValue(products);
      mockPrisma.product.count.mockResolvedValue(1);
      mockPrisma.$transaction.mockResolvedValue([products, 1]);

      const result = await service.getMany(defaultQuery);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
        where: {},
        include: expectedInclude,
        orderBy: { model: 'asc' },
        skip: 0,
        take: 10,
      });
      expect(mockPrisma.product.count).toHaveBeenCalledWith({ where: {} });
      // La lista de variantes no se expone: la respuesta trae solo el producto (y su imagen).
      expect(result.data).toEqual([baseProduct]);
      expect(result.pagination).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('should filter by brand case-insensitive', async () => {
      const query: ProductsQueryDto = { brand: 'nike' };
      mockPrisma.product.findMany.mockResolvedValue([baseProductWithVariants]);
      mockPrisma.product.count.mockResolvedValue(1);
      mockPrisma.$transaction.mockResolvedValue([[baseProductWithVariants], 1]);

      await service.getMany(query);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
        where: {
          brand: { name: { contains: 'nike', mode: 'insensitive' } },
        },
        include: expectedInclude,
        orderBy: { model: 'asc' },
        skip: 0,
        take: 10,
      });
    });

    it('should filter by size and color using product_variant.some', async () => {
      const query: ProductsQueryDto = { size: '42', color: 'blanco' };
      mockPrisma.product.findMany.mockResolvedValue([baseProductWithVariants]);
      mockPrisma.product.count.mockResolvedValue(1);
      mockPrisma.$transaction.mockResolvedValue([[baseProductWithVariants], 1]);

      await service.getMany(query);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
        where: {
          product_variant: {
            some: {
              size: '42',
              color: { contains: 'blanco', mode: 'insensitive' },
            },
          },
        },
        include: expectedInclude,
        orderBy: { model: 'asc' },
        skip: 0,
        take: 10,
      });
    });

    it('should filter by minPrice and maxPrice', async () => {
      const query: ProductsQueryDto = { minPrice: 50, maxPrice: 200 };
      mockPrisma.product.findMany.mockResolvedValue([baseProductWithVariants]);
      mockPrisma.product.count.mockResolvedValue(1);
      mockPrisma.$transaction.mockResolvedValue([[baseProductWithVariants], 1]);

      await service.getMany(query);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
        where: {
          price: { gte: 50, lte: 200 },
        },
        include: expectedInclude,
        orderBy: { model: 'asc' },
        skip: 0,
        take: 10,
      });
    });

    it('should apply sorting by price descending', async () => {
      const query: ProductsQueryDto = { sortBy: 'price', order: 'desc' };
      mockPrisma.product.findMany.mockResolvedValue([baseProductWithVariants]);
      mockPrisma.product.count.mockResolvedValue(1);
      mockPrisma.$transaction.mockResolvedValue([[baseProductWithVariants], 1]);

      await service.getMany(query);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
        where: {},
        include: expectedInclude,
        orderBy: { price: 'desc' },
        skip: 0,
        take: 10,
      });
    });

    it('should apply pagination skip and take correctly', async () => {
      const query: ProductsQueryDto = { page: 2, limit: 5 };
      mockPrisma.product.findMany.mockResolvedValue([baseProductWithVariants]);
      mockPrisma.product.count.mockResolvedValue(12);
      mockPrisma.$transaction.mockResolvedValue([[baseProductWithVariants], 12]);

      const result = await service.getMany(query);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
        where: {},
        include: expectedInclude,
        orderBy: { model: 'asc' },
        skip: 5,
        take: 5,
      });
      expect(result.pagination.totalPages).toBe(3);
      expect(result.pagination.total).toBe(12);
    });

    it('should combine multiple filters at once', async () => {
      const query: ProductsQueryDto = {
        brand: 'adidas',
        size: '41',
        color: 'negro',
        minPrice: 80,
        maxPrice: 150,
        page: 1,
        limit: 20,
      };
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);
      mockPrisma.$transaction.mockResolvedValue([[], 0]);

      await service.getMany(query);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
        where: {
          brand: { name: { contains: 'adidas', mode: 'insensitive' } },
          product_variant: {
            some: {
              size: '41',
              color: { contains: 'negro', mode: 'insensitive' },
            },
          },
          price: { gte: 80, lte: 150 },
        },
        include: expectedInclude,
        orderBy: { model: 'asc' },
        skip: 0,
        take: 20,
      });
    });

    it('should filter by type', async () => {
      const query: ProductsQueryDto = { type: 'SHOE' };
      mockPrisma.product.findMany.mockResolvedValue([baseProductWithVariants]);
      mockPrisma.product.count.mockResolvedValue(1);
      mockPrisma.$transaction.mockResolvedValue([[baseProductWithVariants], 1]);

      await service.getMany(query);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
        where: {
          type: 'SHOE',
        },
        include: expectedInclude,
        orderBy: { model: 'asc' },
        skip: 0,
        take: 10,
      });
      expect(mockPrisma.product.count).toHaveBeenCalledWith({
        where: { type: 'SHOE' },
      });
    });

    it('should filter by usage case-insensitive via product_use', async () => {
      const query: ProductsQueryDto = { usage: 'running' };
      mockPrisma.product.findMany.mockResolvedValue([baseProductWithVariants]);
      mockPrisma.product.count.mockResolvedValue(1);
      mockPrisma.$transaction.mockResolvedValue([[baseProductWithVariants], 1]);

      await service.getMany(query);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
        where: {
          product_use: {
            some: {
              usage: {
                name: { contains: 'running', mode: 'insensitive' },
              },
            },
          },
        },
        include: expectedInclude,
        orderBy: { model: 'asc' },
        skip: 0,
        take: 10,
      });
      expect(mockPrisma.product.count).toHaveBeenCalledWith({
        where: {
          product_use: {
            some: {
              usage: {
                name: { contains: 'running', mode: 'insensitive' },
              },
            },
          },
        },
      });
    });

    it('should expose the image of the highest-priority variant that has one', async () => {
      mockStorage.publicUrl.mockImplementation((key: string) => `https://cdn.test/${key}`);
      const withVariants = {
        ...baseProduct,
        product_variant: [
          { id: 1, color: 'black', priority: 5, image: null },
          {
            id: 2,
            color: 'white',
            priority: 3,
            image: { object_key: 'products/a.webp', width: 600, height: 400 },
          },
        ],
      };
      mockPrisma.$transaction.mockResolvedValue([[withVariants], 1]);

      const result = await service.getMany({});

      expect(mockStorage.publicUrl).toHaveBeenCalledWith('products/a.webp');
      expect(result.data[0].image).toEqual({
        width: 600,
        height: 400,
        url: 'https://cdn.test/products/a.webp',
      });
      expect(result.data[0]).not.toHaveProperty('product_variant');
    });

    it('should return the product without image when no variant has one', async () => {
      mockPrisma.$transaction.mockResolvedValue([[baseProductWithVariants], 1]);

      const result = await service.getMany({});

      expect(result.data[0].image).toBeUndefined();
    });
  });

  describe('search', () => {
    /**
     * Condición esperada para una palabra: debe estar en el modelo o en la marca.
     *
     * @param term - Palabra buscada.
     * @returns Condición de Prisma esperada para esa palabra.
     */
    const termFilter = (term: string) => ({
      OR: [
        { model: { contains: term, mode: 'insensitive' } },
        { brand: { name: { contains: term, mode: 'insensitive' } } },
      ],
    });

    it('should search a single word in model or brand name, including the brand', async () => {
      const query: SearchProductsQueryDto = { q: 'air' };
      mockPrisma.product.findMany.mockResolvedValue([baseProduct]);
      mockPrisma.product.count.mockResolvedValue(1);
      mockPrisma.$transaction.mockResolvedValue([[baseProduct], 1]);

      const result = await service.search(query);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
        where: { AND: [termFilter('air')] },
        include: { brand: true },
        orderBy: { model: 'asc' },
        skip: 0,
        take: 10,
      });
      expect(mockPrisma.product.count).toHaveBeenCalledWith({
        where: { AND: [termFilter('air')] },
      });
      expect(result.data).toEqual([baseProduct]);
      expect(result.pagination).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
    });

    it('should require every word of a multi-word search', async () => {
      const query: SearchProductsQueryDto = { q: 'nike air' };
      mockPrisma.product.findMany.mockResolvedValue([baseProduct]);
      mockPrisma.product.count.mockResolvedValue(1);
      mockPrisma.$transaction.mockResolvedValue([[baseProduct], 1]);

      await service.search(query);

      expect(mockPrisma.product.count).toHaveBeenCalledWith({
        where: { AND: [termFilter('nike'), termFilter('air')] },
      });
    });

    it('should ignore repeated spaces between words', async () => {
      const query: SearchProductsQueryDto = { q: 'nike    air' };
      mockPrisma.product.findMany.mockResolvedValue([baseProduct]);
      mockPrisma.product.count.mockResolvedValue(1);
      mockPrisma.$transaction.mockResolvedValue([[baseProduct], 1]);

      await service.search(query);

      expect(mockPrisma.product.count).toHaveBeenCalledWith({
        where: { AND: [termFilter('nike'), termFilter('air')] },
      });
    });

    it('should apply pagination skip and take correctly', async () => {
      const query: SearchProductsQueryDto = { q: 'nike', page: 2, limit: 5 };
      mockPrisma.product.findMany.mockResolvedValue([baseProduct]);
      mockPrisma.product.count.mockResolvedValue(12);
      mockPrisma.$transaction.mockResolvedValue([[baseProduct], 12]);

      const result = await service.search(query);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith({
        where: { AND: [termFilter('nike')] },
        include: { brand: true },
        orderBy: { model: 'asc' },
        skip: 5,
        take: 5,
      });
      expect(result.pagination).toEqual({ total: 12, page: 2, limit: 5, totalPages: 3 });
    });

    it('should return an empty list without throwing when nothing matches', async () => {
      const query: SearchProductsQueryDto = { q: 'inexistente' };
      mockPrisma.product.findMany.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);
      mockPrisma.$transaction.mockResolvedValue([[], 0]);

      const result = await service.search(query);

      expect(result.data).toEqual([]);
      expect(result.pagination).toEqual({ total: 0, page: 1, limit: 10, totalPages: 0 });
    });
  });

  describe('getOne', () => {
    it('should return the product when found', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(baseProduct);

      const result = await service.getOne(1);

      expect(mockPrisma.product.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(result.data).toEqual([baseProduct]);
      expect(result.pagination.total).toBe(1);
    });

    it('should throw NotFoundException when product does not exist', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      await expect(service.getOne(999)).rejects.toThrow(NotFoundException);
      await expect(service.getOne(999)).rejects.toThrow('Product with id 999 not found.');
    });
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
        include: { product: true, image: true },
      });
      expect(result.data).toHaveLength(2);
    });

    it('should filter variants by brand, size and color via buildProductVariantFilters', async () => {
      const query: ProductsQueryDto = { brand: 'nike', size: '42', color: 'blanco' };
      mockPrisma.product_variant.findMany.mockResolvedValue([variantsWithProduct[0]]);

      await service.getManyVariants(query);

      expect(mockPrisma.product_variant.findMany).toHaveBeenCalledWith({
        where: {
          product: {
            brand: { name: { contains: 'nike', mode: 'insensitive' } },
          },
          size: '42',
          color: { contains: 'blanco', mode: 'insensitive' },
          priority: { gt: 0 },
        },
        include: { product: true, image: true },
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
        include: { product: true, image: true },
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
        include: { product: true, image: true },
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
  });

  describe('getOneVariant', () => {
    it('should return the variant with its product and the product colors when found', async () => {
      const variantWithProduct = { ...baseVariant, product: baseProduct };
      mockPrisma.product_variant.findUnique.mockResolvedValue(variantWithProduct);
      mockPrisma.product_variant.findMany.mockResolvedValue([
        { color: 'blanco' },
        { color: 'negro' },
      ]);

      const result = await service.getOneVariant(1);

      expect(mockPrisma.product_variant.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: { product: true, image: true },
      });
      expect(mockPrisma.product_variant.findMany).toHaveBeenCalledWith({
        where: { product_id: 1 },
        select: { color: true },
        distinct: ['color'],
      });
      expect(result.data).toEqual([variantWithProduct]);
      expect(result.colors).toEqual(['blanco', 'negro']);
      expect(result.pagination.total).toBe(1);
    });

    it('should throw NotFoundException when variant does not exist', async () => {
      mockPrisma.product_variant.findUnique.mockResolvedValue(null);

      await expect(service.getOneVariant(999)).rejects.toThrow(NotFoundException);
      await expect(service.getOneVariant(999)).rejects.toThrow('Variant with id 999 not found.');
    });
  });

  describe('getVariants', () => {
    it('should return all variants of a product with priority > 0 and its colors', async () => {
      const variants = [baseVariant, { ...baseVariant, id: 2, priority: 1, color: 'negro' }];
      const colorRows = [{ color: 'blanco' }, { color: 'negro' }];
      mockPrisma.product_variant.findMany
        .mockResolvedValueOnce(variants)
        .mockResolvedValueOnce(colorRows);

      const result = await service.getVariants(1);

      expect(mockPrisma.product_variant.findMany).toHaveBeenCalledWith({
        where: {
          product_id: 1,
          priority: { gt: 0 },
        },
        include: { image: true },
      });
      expect(mockPrisma.product_variant.findMany).toHaveBeenCalledWith({
        where: { product_id: 1 },
        select: { color: true },
        distinct: ['color'],
      });
      expect(result.data).toEqual(variants);
      expect(result.colors).toEqual(['blanco', 'negro']);
      expect(result.pagination.total).toBe(2);
      expect(result.pagination.limit).toBe(2);
    });

    it('should return empty array and no colors when product has no variants with priority > 0', async () => {
      mockPrisma.product_variant.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce([]);

      const result = await service.getVariants(1);

      expect(result.data).toEqual([]);
      expect(result.colors).toEqual([]);
      expect(result.pagination.total).toBe(0);
    });
  });
});

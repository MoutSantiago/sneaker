import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ProductsService } from './products.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CatalogQueryDto } from './dto/catalog-query.dto';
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
    groupBy: jest.fn(),
    aggregate: jest.fn(),
  },
  product_variant: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    groupBy: jest.fn(),
    aggregate: jest.fn(),
  },
  brand: { findMany: jest.fn() },
  category: { findMany: jest.fn() },
  usage: { findMany: jest.fn() },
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
    const defaultQuery: CatalogQueryDto = {};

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

    /**
     * Simula el resultado de la transacción de Prisma (lista de productos y total).
     *
     * @param total - Total de productos que "encontró" la consulta.
     */
    const givenProducts = (total = 1) => {
      mockPrisma.$transaction.mockResolvedValue([[baseProductWithVariants], total]);
    };

    /**
     * Arma la consulta que getMany debe enviarle a Prisma.
     *
     * @param where - Filtro esperado.
     * @param extra - Datos que cambian respecto de los valores por defecto (orden, paginación).
     * @returns Argumento esperado para `product.findMany`.
     */
    const expectedFindMany = (where: object, extra: object = {}) => ({
      where,
      include: expectedInclude,
      orderBy: [{ model: 'asc' }, { id: 'asc' }],
      skip: 0,
      take: 10,
      ...extra,
    });

    it('should return products with pagination when no filters are applied', async () => {
      givenProducts();

      const result = await service.getMany(defaultQuery);

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(expectedFindMany({}));
      expect(mockPrisma.product.count).toHaveBeenCalledWith({ where: {} });
      // La lista de variantes no se expone: la respuesta trae solo el producto (y su imagen).
      expect(result.data).toEqual([{ ...baseProduct, colors: [] }]);
      expect(result.pagination).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('should filter by several brands using an exact match', async () => {
      givenProducts();

      await service.getMany({ brand: ['Nike', 'Adidas'] });

      const where = { brand: { name: { in: ['Nike', 'Adidas'] } } };
      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(expectedFindMany(where));
      expect(mockPrisma.product.count).toHaveBeenCalledWith({ where });
    });

    it('should filter by several product types', async () => {
      givenProducts();

      await service.getMany({ type: ['SHOELACE', 'INSOLE', 'SOCK'] });

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expectedFindMany({ type: { in: ['SHOELACE', 'INSOLE', 'SOCK'] } }),
      );
    });

    it('should filter by several usages via product_use', async () => {
      givenProducts();

      await service.getMany({ usage: ['running', 'casual'] });

      const where = { product_use: { some: { usage: { name: { in: ['running', 'casual'] } } } } };
      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(expectedFindMany(where));
      expect(mockPrisma.product.count).toHaveBeenCalledWith({ where });
    });

    it('should filter by several categories via has_category', async () => {
      givenProducts();

      await service.getMany({ category: ['Hombre', 'Mujer'] });

      const where = {
        has_category: { some: { category: { name: { in: ['Hombre', 'Mujer'] } } } },
      };
      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(expectedFindMany(where));
      expect(mockPrisma.product.count).toHaveBeenCalledWith({ where });
    });

    it('should filter by several colors using product_variant.some', async () => {
      givenProducts();

      await service.getMany({ color: ['black', 'white'] });

      const where = {
        product_variant: { some: { priority: { gt: 0 }, color: { in: ['black', 'white'] } } },
      };
      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(expectedFindMany(where));
    });

    it('should filter by a size range using gte and lte', async () => {
      givenProducts();

      await service.getMany({ minSize: 38, maxSize: 44.5 });

      const where = {
        product_variant: { some: { priority: { gt: 0 }, size: { gte: 38, lte: 44.5 } } },
      };
      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(expectedFindMany(where));
    });

    it('should accept only one end of the size range', async () => {
      givenProducts();

      await service.getMany({ minSize: 40 });
      await service.getMany({ maxSize: 42 });

      expect(mockPrisma.product.findMany).toHaveBeenNthCalledWith(
        1,
        expectedFindMany({ product_variant: { some: { priority: { gt: 0 }, size: { gte: 40 } } } }),
      );
      expect(mockPrisma.product.findMany).toHaveBeenNthCalledWith(
        2,
        expectedFindMany({ product_variant: { some: { priority: { gt: 0 }, size: { lte: 42 } } } }),
      );
    });

    it('should evaluate color and size range on the same variant', async () => {
      givenProducts();

      await service.getMany({ color: ['black'], minSize: 40, maxSize: 42 });

      const where = {
        product_variant: {
          some: { priority: { gt: 0 }, size: { gte: 40, lte: 42 }, color: { in: ['black'] } },
        },
      };
      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(expectedFindMany(where));
    });

    it('should ignore empty lists', async () => {
      givenProducts();

      await service.getMany({ brand: [], type: [], usage: [], category: [], color: [] });

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(expectedFindMany({}));
      expect(mockPrisma.product.count).toHaveBeenCalledWith({ where: {} });
    });

    it('should filter by minPrice and maxPrice', async () => {
      givenProducts();

      await service.getMany({ minPrice: 50, maxPrice: 200 });

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expectedFindMany({ price: { gte: 50, lte: 200 } }),
      );
    });

    it('should apply sorting by price descending', async () => {
      givenProducts();

      await service.getMany({ sortBy: 'price', order: 'desc' });

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expectedFindMany({}, { orderBy: [{ price: 'desc' }, { id: 'asc' }] }),
      );
    });

    it('should apply pagination skip and take correctly', async () => {
      givenProducts(12);

      const result = await service.getMany({ page: 2, limit: 5 });

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expectedFindMany({}, { skip: 5, take: 5 }),
      );
      expect(result.pagination.totalPages).toBe(3);
      expect(result.pagination.total).toBe(12);
    });

    it('should combine multiple filters at once', async () => {
      givenProducts();

      await service.getMany({
        brand: ['Adidas'],
        type: ['SHOE'],
        usage: ['running'],
        category: ['Hombre'],
        color: ['black'],
        minSize: 41,
        maxSize: 43,
        minPrice: 80,
        maxPrice: 150,
        page: 1,
        limit: 20,
      });

      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(
        expectedFindMany(
          {
            brand: { name: { in: ['Adidas'] } },
            type: { in: ['SHOE'] },
            product_use: { some: { usage: { name: { in: ['running'] } } } },
            has_category: { some: { category: { name: { in: ['Hombre'] } } } },
            product_variant: {
              some: { priority: { gt: 0 }, size: { gte: 41, lte: 43 }, color: { in: ['black'] } },
            },
            price: { gte: 80, lte: 150 },
          },
          { take: 20 },
        ),
      );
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
      givenProducts();

      const result = await service.getMany({});

      expect(result.data[0].image).toBeUndefined();
    });

    it('should list the distinct colors of the visible variants in priority order', async () => {
      mockPrisma.$transaction.mockResolvedValue([
        [
          {
            ...baseProduct,
            product_variant: [
              { id: 1, color: 'yellow', priority: 5, image: null },
              { id: 2, color: 'gray', priority: 4, image: null },
              { id: 3, color: 'yellow', priority: 2, image: null },
            ],
          },
        ],
        1,
      ]);

      const result = await service.getMany({});

      expect(result.data[0].colors).toEqual(['yellow', 'gray']);
    });

    it('should report the color of the variant whose image is shown', async () => {
      mockStorage.publicUrl.mockImplementation((key: string) => `https://cdn.test/${key}`);
      mockPrisma.$transaction.mockResolvedValue([
        [
          {
            ...baseProduct,
            product_variant: [
              { id: 1, color: 'black', priority: 5, image: null },
              {
                id: 2,
                color: 'white',
                priority: 3,
                image: { object_key: 'white.webp', width: 600, height: 400 },
              },
            ],
          },
        ],
        1,
      ]);

      const result = await service.getMany({});

      expect(result.data[0].color).toBe('white');
    });

    it('should show the variant of the selected color when filtering by color', async () => {
      mockStorage.publicUrl.mockImplementation((key: string) => `https://cdn.test/${key}`);
      mockPrisma.$transaction.mockResolvedValue([
        [
          {
            ...baseProduct,
            product_variant: [
              {
                id: 1,
                color: 'yellow',
                priority: 5,
                image: { object_key: 'yellow.webp', width: 600, height: 400 },
              },
              {
                id: 2,
                color: 'gray',
                priority: 3,
                image: { object_key: 'gray.webp', width: 600, height: 400 },
              },
            ],
          },
        ],
        1,
      ]);

      const result = await service.getMany({ color: ['gray'] });

      expect(result.data[0].color).toBe('gray');
      expect(result.data[0].image?.url).toBe('https://cdn.test/gray.webp');
      expect(result.data[0].colors).toEqual(['yellow', 'gray']);
    });

    it('should use the first variant when none has an image', async () => {
      mockPrisma.$transaction.mockResolvedValue([
        [
          {
            ...baseProduct,
            product_variant: [
              { id: 1, color: 'black', priority: 5, image: null },
              { id: 2, color: 'white', priority: 3, image: null },
            ],
          },
        ],
        1,
      ]);

      const result = await service.getMany({});

      expect(result.data[0].color).toBe('black');
      expect(result.data[0].image).toBeUndefined();
    });

    it('should return no color when the product has no visible variants', async () => {
      givenProducts();

      const result = await service.getMany({});

      expect(result.data[0].color).toBeUndefined();
      expect(result.data[0].colors).toEqual([]);
    });
  });

  describe('getFilters', () => {
    const visible = { priority: { gt: 0 } };

    /** Simula un valor Decimal de la base (Prisma devuelve objetos, no números). */
    const decimal = (value: string) => ({ toString: () => value });

    // Resultados que devuelve Prisma para un catálogo vacío.
    const emptyCatalog = {
      total: 0,
      types: [],
      brands: [],
      categories: [],
      usages: [],
      colors: [],
      colorPairs: [],
      price: { _min: { price: null }, _max: { price: null } },
      size: { _min: { size: null }, _max: { size: null } },
    };

    /**
     * Define lo que devuelve cada consulta de Prisma que usa getFilters.
     *
     * @param data - Resultados que reemplazan a los de un catálogo vacío.
     */
    const givenCatalog = (data: Record<string, unknown> = {}) => {
      const catalog = { ...emptyCatalog, ...data };
      mockPrisma.product.count.mockResolvedValue(catalog.total);
      mockPrisma.product.groupBy.mockResolvedValue(catalog.types);
      mockPrisma.brand.findMany.mockResolvedValue(catalog.brands);
      mockPrisma.category.findMany.mockResolvedValue(catalog.categories);
      mockPrisma.usage.findMany.mockResolvedValue(catalog.usages);
      // Hay dos groupBy sobre variantes: se distinguen por los campos agrupados.
      mockPrisma.product_variant.groupBy.mockImplementation(({ by }: { by: string[] }) =>
        Promise.resolve(by.length === 1 ? catalog.colors : catalog.colorPairs),
      );
      mockPrisma.product.aggregate.mockResolvedValue(catalog.price);
      mockPrisma.product_variant.aggregate.mockResolvedValue(catalog.size);
    };

    it('should return the options of every group with their counts', async () => {
      givenCatalog({
        total: 7,
        types: [
          { type: 'SHOE', _count: { _all: 5 } },
          { type: 'SOCK', _count: { _all: 2 } },
        ],
        brands: [
          { name: 'Adidas', _count: { product: 3 } },
          { name: 'Nike', _count: { product: 4 } },
        ],
        categories: [{ name: 'Hombre', _count: { has_category: 6 } }],
        usages: [{ name: 'running', _count: { product_use: 2 } }],
        colors: [
          { color: 'black', _count: { _all: 3 } },
          { color: 'white', _count: { _all: 1 } },
        ],
        colorPairs: [
          { color: 'black', product_id: 1, _count: { _all: 2 } },
          { color: 'black', product_id: 2, _count: { _all: 1 } },
          { color: 'white', product_id: 1, _count: { _all: 1 } },
        ],
        price: { _min: { price: decimal('15.00') }, _max: { price: decimal('220.00') } },
        size: { _min: { size: decimal('35.5') }, _max: { size: decimal('47.0') } },
      });

      const result = await service.getFilters({});

      expect(result).toEqual({
        total: 7,
        types: [
          { value: 'SHOELACE', count: 0 },
          { value: 'SHOE', count: 5 },
          { value: 'INSOLE', count: 0 },
          { value: 'SOCK', count: 2 },
        ],
        categories: [{ value: 'Hombre', count: 6 }],
        brands: [
          { value: 'Adidas', count: 3 },
          { value: 'Nike', count: 4 },
        ],
        colors: [
          { value: 'black', count: 2 },
          { value: 'white', count: 1 },
        ],
        usages: [{ value: 'running', count: 2 }],
        price: { min: 15, max: 220 },
        size: { min: 35.5, max: 47 },
      });
    });

    it('should always list the four product types, with zero when none match', async () => {
      givenCatalog();

      const result = await service.getFilters({});

      expect(result.types).toEqual([
        { value: 'SHOELACE', count: 0 },
        { value: 'SHOE', count: 0 },
        { value: 'INSOLE', count: 0 },
        { value: 'SOCK', count: 0 },
      ]);
    });

    it('should keep every catalog color in the list with zero when none matches', async () => {
      givenCatalog({
        colors: [
          { color: 'black', _count: { _all: 3 } },
          { color: 'red', _count: { _all: 1 } },
        ],
      });

      const result = await service.getFilters({});

      expect(result.colors).toEqual([
        { value: 'black', count: 0 },
        { value: 'red', count: 0 },
      ]);
    });

    it('should return null limits when there is no data', async () => {
      givenCatalog();

      const result = await service.getFilters({});

      expect(result.price).toEqual({ min: null, max: null });
      expect(result.size).toEqual({ min: null, max: null });
    });

    it('should calculate the price and size limits over the whole visible catalog', async () => {
      givenCatalog();

      await service.getFilters({ minPrice: 50, minSize: 40 });

      expect(mockPrisma.product.aggregate).toHaveBeenCalledWith({
        _min: { price: true },
        _max: { price: true },
      });
      expect(mockPrisma.product_variant.aggregate).toHaveBeenCalledWith({
        _min: { size: true },
        _max: { size: true },
        where: visible,
      });
    });

    it('should not apply the selection of a group to its own counters', async () => {
      givenCatalog();
      const query = {
        brand: ['Nike'],
        type: ['SHOE' as const],
        usage: ['running'],
        category: ['Hombre'],
        color: ['black'],
        minPrice: 10,
      };
      // Cada parte del filtro completo, para armar "todo menos un grupo".
      const parts = {
        brand: { brand: { name: { in: ['Nike'] } } },
        type: { type: { in: ['SHOE'] } },
        usage: { product_use: { some: { usage: { name: { in: ['running'] } } } } },
        category: { has_category: { some: { category: { name: { in: ['Hombre'] } } } } },
        color: { product_variant: { some: { priority: { gt: 0 }, color: { in: ['black'] } } } },
        price: { price: { gte: 10 } },
      };
      const whereWithout = (omitted?: keyof typeof parts) =>
        Object.assign(
          {},
          ...Object.entries(parts)
            .filter(([key]) => key !== omitted)
            .map(([, value]) => value),
        ) as Record<string, unknown>;

      await service.getFilters(query);

      // El total usa todos los filtros.
      expect(mockPrisma.product.count).toHaveBeenCalledWith({ where: whereWithout() });
      expect(mockPrisma.product.groupBy).toHaveBeenCalledWith({
        by: ['type'],
        where: whereWithout('type'),
        _count: { _all: true },
      });
      expect(mockPrisma.brand.findMany).toHaveBeenCalledWith({
        select: { name: true, _count: { select: { product: { where: whereWithout('brand') } } } },
        orderBy: { name: 'asc' },
      });
      expect(mockPrisma.category.findMany).toHaveBeenCalledWith({
        select: {
          name: true,
          _count: {
            select: { has_category: { where: { product: whereWithout('category') } } },
          },
        },
        orderBy: { name: 'asc' },
      });
      expect(mockPrisma.usage.findMany).toHaveBeenCalledWith({
        select: {
          name: true,
          _count: { select: { product_use: { where: { product: whereWithout('usage') } } } },
        },
        orderBy: { name: 'asc' },
      });
      expect(mockPrisma.product_variant.groupBy).toHaveBeenCalledWith({
        by: ['color', 'product_id'],
        where: { ...visible, product: whereWithout('color') },
        _count: { _all: true },
      });
    });

    it('should count colors only on visible variants inside the size range', async () => {
      givenCatalog();

      await service.getFilters({ minSize: 40, maxSize: 42 });

      const sizeRange = { gte: 40, lte: 42 };
      expect(mockPrisma.product_variant.groupBy).toHaveBeenCalledWith({
        by: ['color', 'product_id'],
        where: {
          ...visible,
          size: sizeRange,
          product: { product_variant: { some: { ...visible, size: sizeRange } } },
        },
        _count: { _all: true },
      });
    });

    it('should list every color of the catalog regardless of the current selection', async () => {
      givenCatalog();

      await service.getFilters({ color: ['black'] });

      expect(mockPrisma.product_variant.groupBy).toHaveBeenCalledWith({
        by: ['color'],
        where: visible,
        _count: { _all: true },
        orderBy: { color: 'asc' },
      });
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

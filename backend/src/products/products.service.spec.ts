import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { ProductsService } from './products.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { StockAvailabilityService } from '../common/stock-availability.service';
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
jest.mock('../common/stock-availability.service', () => ({
  StockAvailabilityService: jest.fn(),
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
  sale: { findFirst: jest.fn(), findMany: jest.fn() },
  cart: { findUnique: jest.fn() },
  cart_item: { findMany: jest.fn() },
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

/**
 * Mock de StockAvailabilityService. Por defecto no modifica el stock
 * (devuelve un mapa vacío, así que enriquecer conserva el stock de BD).
 */
const mockStockAvailability = {
  getAvailableStocks: jest.fn().mockResolvedValue(new Map()),
} as any;

describe('ProductsService', () => {
  let service: ProductsService;
  let module: TestingModule;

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

    const moduleInstance: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: StorageService, useValue: mockStorage },
        { provide: StockAvailabilityService, useValue: mockStockAvailability },
      ],
    }).compile();

    module = moduleInstance;
    service = module.get<ProductsService>(ProductsService);
  });
  /**
   * Condición esperada para una palabra en el catálogo: debe estar en alguno de los seis campos.
   *
   * @param term - Palabra buscada.
   * @returns Condición de Prisma esperada para esa palabra.
   */
  const catalogTermFilter = (term: string) => ({
    OR: [
      { model: { contains: term, mode: 'insensitive' } },
      { brand: { name: { contains: term, mode: 'insensitive' } } },
      { description: { contains: term, mode: 'insensitive' } },
      { has_category: { some: { category: { name: { contains: term, mode: 'insensitive' } } } } },
      { has_tag: { some: { tag: { name: { contains: term, mode: 'insensitive' } } } } },
      { product_use: { some: { usage: { name: { contains: term, mode: 'insensitive' } } } } },
    ],
  });

  describe('getMany', () => {
    const defaultQuery: CatalogQueryDto = {};

    // getMany devuelve cada producto con sus variantes visibles (y la imagen de cada una).
    const baseProductWithVariants = { ...baseProduct, product_variant: [] };

    // Include que getMany debe enviarle a Prisma para obtener las imágenes.
    const expectedInclude = {
      brand: true,
      has_category: { include: { category: true } },
      has_tag: { include: { tag: true } },
      product_use: { include: { usage: true } },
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
      expect(result.data).toEqual([{ ...baseProduct, colors: [], inCart: false }]);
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

    it('should require every word of the search text in any of the six fields', async () => {
      givenProducts();

      await service.getMany({ q: 'nike air' });

      const where = { AND: [catalogTermFilter('nike'), catalogTermFilter('air')] };
      expect(mockPrisma.product.findMany).toHaveBeenCalledWith(expectedFindMany(where));
      expect(mockPrisma.product.count).toHaveBeenCalledWith({ where });
    });

    it('should combine the search text with the other filters', async () => {
      givenProducts();

      await service.getMany({ q: 'air', brand: ['Nike'] });

      expect(mockPrisma.product.count).toHaveBeenCalledWith({
        where: {
          AND: [catalogTermFilter('air')],
          brand: { name: { in: ['Nike'] } },
        },
      });
    });

    it('should keep the category and usage filters when searching', async () => {
      givenProducts();

      await service.getMany({ q: 'running', category: ['Casual'], usage: ['skate'] });

      expect(mockPrisma.product.count).toHaveBeenCalledWith({
        where: {
          AND: [catalogTermFilter('running')],
          product_use: { some: { usage: { name: { in: ['skate'] } } } },
          has_category: { some: { category: { name: { in: ['Casual'] } } } },
        },
      });
    });

    it('should not filter when the search text is empty', async () => {
      givenProducts();

      await service.getMany({ q: '' });

      expect(mockPrisma.product.count).toHaveBeenCalledWith({ where: {} });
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

    it('should add sale_price and sale_percentage when there is an active promotion', async () => {
      mockStorage.publicUrl.mockImplementation((key: string) => `https://cdn.test/${key}`);
      const productWithPromo = {
        ...baseProduct,
        brand: { id: 1, name: 'Nike' },
        brand_id: 1,
        has_category: [],
        has_tag: [],
        product_use: [],
        product_variant: [
          {
            id: 1,
            color: 'white',
            priority: 3,
            image: { object_key: 'a.webp', width: 100, height: 100 },
          },
        ],
      };
      mockPrisma.$transaction.mockResolvedValue([[productWithPromo], 1]);
      mockPrisma.sale.findMany.mockResolvedValueOnce([{ discount_percentage: 20 }]);

      const result = await service.getMany({});

      expect(result.data[0].sale_price).toBe(96);
      expect(result.data[0].sale_percentage).toBe(20);
    });

    it('should not add sale fields when there is no active promotion', async () => {
      const productWithoutPromo = {
        ...baseProduct,
        brand: { id: 1, name: 'Nike' },
        brand_id: 1,
        has_category: [],
        has_tag: [],
        product_use: [],
        product_variant: [{ id: 1, color: 'white', priority: 3, image: null }],
      };
      mockPrisma.$transaction.mockResolvedValue([[productWithoutPromo], 1]);
      mockPrisma.sale.findMany.mockResolvedValueOnce([]);

      const result = await service.getMany({});

      expect(result.data[0].sale_price).toBeUndefined();
      expect(result.data[0].sale_percentage).toBeUndefined();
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

    it('should apply the search text to the total and to the counters', async () => {
      givenCatalog();

      await service.getFilters({ q: 'air' });

      const search = { AND: [catalogTermFilter('air')] };
      expect(mockPrisma.product.count).toHaveBeenCalledWith({ where: search });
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
    it('should return the product with its usage when found', async () => {
      const productWithRelations = {
        ...baseProduct,
        brand: { id: 1, name: 'Nike' },
        has_category: [{ category: { id: 10, name: 'Deportes' } }],
        has_tag: [{ tag: { id: 20, name: 'running' } }],
        product_use: [
          { usage: { id: 30, name: 'running' } },
          { usage: { id: 31, name: 'training' } },
        ],
        product_variant: [
          { ...baseVariant, image: { id: 1, object_key: 'key1', width: 100, height: 100 } },
          {
            ...baseVariant,
            id: 2,
            size: { toString: () => '43' } as product_variant['size'],
            color: 'black',
            image: null,
          },
        ],
      };
      mockPrisma.product.findUnique.mockResolvedValue(productWithRelations);
      const bucket = module.get<StorageService>(StorageService);
      jest.spyOn(bucket, 'publicUrl').mockReturnValue('http://bucket/key1');

      const result = await service.getOne(1);

      expect(mockPrisma.product.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          brand: true,
          has_category: { include: { category: true } },
          has_tag: { include: { tag: true } },
          product_use: { include: { usage: true } },
          product_variant: {
            include: {
              image: true,
            },
          },
        },
      });
      expect(result.id).toBe(1);
      expect(result.model).toBe('Air Max 90');
      expect(result.price).toBe(120);
      expect(result.type).toBe('SHOE');
      expect(result.material).toBe('cuero');
      expect(result.brand).toBe('Nike');
      expect(result.usages).toEqual(['running', 'training']);
      expect(result.tags).toEqual(['running']);
      expect(result.categories).toEqual(['Deportes']);
      expect(result.variants).toHaveLength(2);
      expect(result.variants[0].image).toEqual({
        width: 100,
        height: 100,
        url: 'http://bucket/key1',
      });
      expect(result.variants[1].image).toBeUndefined();
      expect(result.colors).toEqual(expect.arrayContaining(['white', 'black']));
      expect(result.sizes).toEqual(expect.arrayContaining([42, 43]));
    });

    it('should throw NotFoundException when product does not exist', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);

      await expect(service.getOne(999)).rejects.toThrow(NotFoundException);
      await expect(service.getOne(999)).rejects.toThrow('Product with id 999 not found.');
    });

    it('should return available stock instead of db stock in variants', async () => {
      const productWithRelations = {
        ...baseProduct,
        brand: { id: 1, name: 'Nike' },
        has_category: [],
        has_tag: [],
        product_use: [],
        product_variant: [{ ...baseVariant, stock: 10, image: null }],
      };
      mockPrisma.product.findUnique.mockResolvedValue(productWithRelations);
      mockStockAvailability.getAvailableStocks.mockResolvedValue(new Map([[1, 3]]));

      const result = await service.getOne(1);

      expect(result.variants[0].stock).toBe(3);
    });

    it('should add sale_price and sale_percentage at product level when there is an active promotion', async () => {
      const productWithRelations = {
        ...baseProduct,
        brand: { id: 1, name: 'Nike' },
        brand_id: 1,
        has_category: [],
        has_tag: [],
        product_use: [],
        product_variant: [{ ...baseVariant, image: null }],
      };
      mockPrisma.product.findUnique.mockResolvedValue(productWithRelations);
      mockPrisma.sale.findMany.mockResolvedValue([{ discount_percentage: 20 }]);

      const result = await service.getOne(1);

      expect(result.sale_price).toBe(96);
      expect(result.sale_percentage).toBe(20);
    });

    it('should not add sale fields when there is no active promotion', async () => {
      const productWithRelations = {
        ...baseProduct,
        brand: { id: 1, name: 'Nike' },
        brand_id: 1,
        has_category: [],
        has_tag: [],
        product_use: [],
        product_variant: [{ ...baseVariant, image: null }],
      };
      mockPrisma.product.findUnique.mockResolvedValue(productWithRelations);
      mockPrisma.sale.findMany.mockResolvedValue([]);

      const result = await service.getOne(1);

      expect(result.sale_price).toBeUndefined();
      expect(result.sale_percentage).toBeUndefined();
    });

    it('should apply the promotion with the highest discount when multiple are active', async () => {
      const productWithRelations = {
        ...baseProduct,
        brand: { id: 1, name: 'Nike' },
        brand_id: 1,
        has_category: [],
        has_tag: [],
        product_use: [],
        product_variant: [{ ...baseVariant, image: null }],
      };
      mockPrisma.product.findUnique.mockResolvedValue(productWithRelations);
      mockPrisma.sale.findMany.mockResolvedValue([
        { discount_percentage: 10 },
        { discount_percentage: 30 },
        { discount_percentage: 20 },
      ]);

      const result = await service.getOne(1);

      expect(result.sale_price).toBe(84);
      expect(result.sale_percentage).toBe(30);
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

  describe('getOneVariant', () => {
    it('should return the variant with its product and the product colors when found', async () => {
      const variantWithProduct = { ...baseVariant, product: baseProduct };
      mockPrisma.product_variant.findUnique.mockResolvedValue(variantWithProduct);
      mockPrisma.product_variant.findMany.mockResolvedValue([
        { color: 'white' },
        { color: 'black' },
      ]);
      mockPrisma.cart.findUnique.mockResolvedValue(null);
      mockPrisma.cart_item.findMany.mockResolvedValue([]);

      const result = await service.getOneVariant(1, undefined);

      expect(mockPrisma.product_variant.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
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
      expect(mockPrisma.product_variant.findMany).toHaveBeenCalledWith({
        where: { product_id: 1 },
        select: { color: true },
        distinct: ['color'],
      });
      expect(result.data).toEqual([{ ...variantWithProduct, image: undefined, inCart: false }]);
      expect(result.colors).toEqual(['white', 'black']);
      expect(result.pagination.total).toBe(1);
    });

    it('should mark inCart true when the variant is in the user cart', async () => {
      const variantWithProduct = { ...baseVariant, product: baseProduct };
      mockPrisma.product_variant.findUnique.mockResolvedValue(variantWithProduct);
      mockPrisma.product_variant.findMany.mockResolvedValue([
        { color: 'white' },
        { color: 'black' },
      ]);
      mockPrisma.cart.findUnique.mockResolvedValue({ id: 5 });
      mockPrisma.cart_item.findMany.mockResolvedValue([{ product_variant_id: 1 }]);

      const result = await service.getOneVariant(1, 1);

      expect(mockPrisma.cart.findUnique).toHaveBeenCalledWith({
        where: { user_id: 1 },
        select: { id: true },
      });
      expect(mockPrisma.cart_item.findMany).toHaveBeenCalledWith({
        where: { cart_id: 5 },
        select: { product_variant_id: true },
      });
      expect(result.data[0].inCart).toBe(true);
    });

    it('should add sale_price and sale_percentage when there is an active promotion', async () => {
      const variantWithProduct = {
        ...baseVariant,
        product: {
          ...baseProduct,
          brand_id: 1,
          has_category: [],
          has_tag: [],
          product_use: [],
        },
      };
      mockPrisma.product_variant.findUnique.mockResolvedValue(variantWithProduct);
      mockPrisma.product_variant.findMany.mockResolvedValue([{ color: 'white' }]);
      mockPrisma.cart.findUnique.mockResolvedValue(null);
      mockPrisma.cart_item.findMany.mockResolvedValue([]);
      mockPrisma.sale.findMany.mockResolvedValue([{ discount_percentage: 25 }]);

      const result = await service.getOneVariant(1, undefined);

      expect(result.data[0].sale_price).toBe(90);
      expect(result.data[0].sale_percentage).toBe(25);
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

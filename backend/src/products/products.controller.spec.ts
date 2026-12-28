import { Test, TestingModule } from '@nestjs/testing';
import { ProductsController } from './products.controller';
import { CatalogService } from './catalog.service';
import { HeaderFiltersService } from './header-filters.service';
import { ProductDetailService } from './product-detail.service';
import { VariantService } from './variant.service';
import { ProductsQueryDto } from './dto/products-query.dto';
import { SearchProductsQueryDto } from './dto/search-products-query.dto';
import { CatalogQueryDto } from './dto/catalog-query.dto';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';

// Mock de los módulos generados de Prisma para evitar cargar el cliente real
// (usa imports .js con moduleFormat cjs que Jest no resuelve en este entorno).
jest.mock('../generated/prisma/client', () => ({}));
jest.mock('../generated/prisma/models', () => ({}));
jest.mock('../prisma/prisma.service', () => ({
  PrismaService: jest.fn(),
}));

// Mock de OptionalJwtAuthGuard para evitar resolver JwtService en el módulo de prueba
jest.mock('../auth/optional-jwt-auth.guard', () => ({
  OptionalJwtAuthGuard: jest.fn(),
}));

const mockOptionalJwtAuthGuard = {
  canActivate: jest.fn(() => true),
};

import { product, product_variant } from '../generated/prisma/client';

/**
 * Mock del servicio. El controlador se testa de forma aislada,
 * sin llamar a la base de datos ni instalar el módulo real.
 */
const mockCatalogService = { getMany: jest.fn(), search: jest.fn(), getFilters: jest.fn() };
const mockDetailService = { getOne: jest.fn(), getOneVariant: jest.fn() };
const mockVariantService = { getManyVariants: jest.fn(), getSimilarVariants: jest.fn() };
const mockHeaderFiltersService = { getHeaderFilters: jest.fn() };

describe('ProductsController', () => {
  let controller: ProductsController;

  const baseProduct: product = {
    id: 1,
    model: 'Air Max 90',
    description: 'Zapatilla clásica',
    brand_id: 1,
    price: 120.0 as unknown as product['price'],
    type: 'SHOE',
    material: 'cuero',
  };

  const baseVariant: product_variant = {
    id: 1,
    product_id: 1,
    size: 42 as unknown as product_variant['size'],
    color: 'white',
    stock: 10,
    priority: 3,
    image_id: null,
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        { provide: CatalogService, useValue: mockCatalogService },
        { provide: ProductDetailService, useValue: mockDetailService },
        { provide: VariantService, useValue: mockVariantService },
        { provide: HeaderFiltersService, useValue: mockHeaderFiltersService },
      ],
    })
      .overrideGuard(OptionalJwtAuthGuard)
      .useValue(mockOptionalJwtAuthGuard)
      .compile();

    controller = module.get<ProductsController>(ProductsController);
  });

  describe('getMany', () => {
    it('should call service.getMany with the query and return its result', async () => {
      const query: CatalogQueryDto = { brand: ['nike'], page: 1, limit: 10 };
      const expected = {
        data: [baseProduct],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockCatalogService.getMany.mockResolvedValue(expected);

      const result = await controller.getMany(query, undefined);

      expect(mockCatalogService.getMany).toHaveBeenCalledWith(query, undefined);
      expect(result).toEqual(expected);
    });
  });

  describe('search', () => {
    it('should call service.search with the query and return its result', async () => {
      const query: SearchProductsQueryDto = { q: 'nike', page: 1, limit: 5 };
      const expected = {
        data: [baseProduct],
        pagination: { total: 1, page: 1, limit: 5, totalPages: 1 },
      };
      mockCatalogService.search.mockResolvedValue(expected);

      const result = await controller.search(query);

      expect(mockCatalogService.search).toHaveBeenCalledWith(query);
      expect(result).toEqual(expected);
    });

    it('should return an empty result without throwing when there are no matches', async () => {
      const query: SearchProductsQueryDto = { q: 'inexistente' };
      const expected = {
        data: [],
        pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
      };
      mockCatalogService.search.mockResolvedValue(expected);

      const result = await controller.search(query);

      expect(result).toEqual(expected);
    });
  });

  describe('getFilters', () => {
    it('should call service.getFilters with the query and return its result', async () => {
      const query: CatalogQueryDto = { brand: ['nike'], minSize: 40 };
      const expected = {
        total: 1,
        types: [{ value: 'SHOE', count: 1 }],
        categories: [],
        brands: [{ value: 'nike', count: 1 }],
        colors: [],
        usages: [],
        price: { min: 10, max: 20 },
        size: { min: 38, max: 44 },
      };
      mockCatalogService.getFilters.mockResolvedValue(expected);

      const result = await controller.getFilters(query);

      expect(mockCatalogService.getFilters).toHaveBeenCalledWith(query);
      expect(result).toEqual(expected);
    });
  });

  describe('getOne', () => {
    it('should call service.getOne with the parsed id and return its result', async () => {
      const expected = {
        id: 1,
        model: 'Air Max 90',
        description: 'Zapatilla clásica',
        price: 120,
        type: 'SHOE',
        material: 'cuero',
        brand: 'Nike',
        variants: [baseVariant],
        colors: ['white'],
        sizes: [42],
      };
      mockDetailService.getOne.mockResolvedValue(expected);

      const result = await controller.getOne(1, undefined);

      expect(mockDetailService.getOne).toHaveBeenCalledWith(1, undefined);
      expect(result).toEqual(expected);
    });
  });

  describe('getManyVariants', () => {
    it('should call service.getManyVariants with the query and return its result', async () => {
      const query: ProductsQueryDto = { size: '42' };
      const expected = {
        data: [baseVariant],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockVariantService.getManyVariants.mockResolvedValue(expected);

      const result = await controller.getManyVariants(query, undefined);

      expect(mockVariantService.getManyVariants).toHaveBeenCalledWith(query, undefined);
      expect(result).toEqual(expected);
    });
  });

  describe('getOneVariant', () => {
    it('should call service.getOneVariant with the parsed id and return its result', async () => {
      const variantWithProduct = { ...baseVariant, product: baseProduct };
      const expected = {
        data: [variantWithProduct],
        pagination: { total: 1, page: 0, limit: 1, totalPages: 0 },
      };
      mockDetailService.getOneVariant.mockResolvedValue(expected);

      const result = await controller.getOneVariant(1, undefined);

      expect(mockDetailService.getOneVariant).toHaveBeenCalledWith(1, undefined);
      expect(result).toEqual(expected);
    });
  });

  describe('getVariants', () => {
    it('should call service.getOneVariant with the parsed id and return its result', async () => {
      const variants = [baseVariant];
      const expected = {
        data: variants,
        pagination: { total: 1, page: 0, limit: 1, totalPages: 0 },
      };
      mockDetailService.getOneVariant.mockResolvedValue(expected);

      const result = await controller.getVariants(1, undefined);

      expect(mockDetailService.getOneVariant).toHaveBeenCalledWith(1, undefined);
      expect(result).toEqual(expected);
    });
  });

  describe('getSimilarVariants', () => {
    it('should call service.getSimilarVariants with the parsed id and limit and return its result', async () => {
      const expected = {
        data: [baseVariant],
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
      };
      mockVariantService.getSimilarVariants.mockResolvedValue(expected);

      const result = await controller.getSimilarVariants(1, 5, undefined);

      expect(mockVariantService.getSimilarVariants).toHaveBeenCalledWith(1, 5, undefined);
      expect(result).toEqual(expected);
    });
  });

  describe('getHeaderFilters', () => {
    it('should call headerFiltersService.getHeaderFilters and return its result', async () => {
      const expected = { categories: [], brands: [] };
      mockHeaderFiltersService.getHeaderFilters.mockResolvedValue(expected);

      const result = await controller.getHeaderFilters();

      expect(mockHeaderFiltersService.getHeaderFilters).toHaveBeenCalled();
      expect(result).toEqual(expected);
    });
  });
});

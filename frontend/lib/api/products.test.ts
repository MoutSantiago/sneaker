import { apiPublic } from '../axios/public';
import { apiPrivate } from '../axios/private';
import { getCatalogFilters, getCatalogProducts } from './products';
import type { CatalogQuery } from '@/types';

// Mock axios
jest.mock('../axios/public', () => ({
  apiPublic: {
    get: jest.fn(),
  },
}));
jest.mock('../axios/private', () => ({
  apiPrivate: {
    get: jest.fn(),
  },
}));

const mockApiPublic = apiPublic as jest.Mocked<typeof apiPublic>;
const mockApiPrivate = apiPrivate as jest.Mocked<typeof apiPrivate>;

/**
 * Selección vacía: sin filtros y con el orden por defecto.
 */
const emptyQuery: CatalogQuery = {
  brand: [],
  type: [],
  color: [],
  usage: [],
  category: [],
  sortBy: 'model',
  order: 'asc',
};

describe('lib/api/products', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getCatalogProducts', () => {
    it('should request the first page of 15 products by default and return the response', async () => {
      const response = {
        data: [],
        pagination: { total: 40, page: 1, limit: 15, totalPages: 3 },
      };
      mockApiPrivate.get.mockResolvedValue({ data: response });

      const result = await getCatalogProducts(emptyQuery);

      expect(mockApiPrivate.get).toHaveBeenCalledWith('/products', {
        params: { page: '1', limit: '15' },
      });
      expect(mockApiPublic.get).not.toHaveBeenCalled();
      expect(result).toEqual(response);
    });

    it('should send the filters, the sort and the requested page', async () => {
      mockApiPrivate.get.mockResolvedValue({ data: { data: [], pagination: {} } });

      await getCatalogProducts(
        { ...emptyQuery, brand: ['Nike', 'Adidas'], minSize: 40, sortBy: 'price', order: 'desc' },
        2,
        5,
      );

      expect(mockApiPrivate.get).toHaveBeenCalledWith('/products', {
        params: {
          brand: 'Nike,Adidas',
          minSize: '40',
          sortBy: 'price',
          order: 'desc',
          page: '2',
          limit: '5',
        },
      });
      expect(mockApiPublic.get).not.toHaveBeenCalled();
    });

    it('should return an empty page with the requested page and limit when the request fails', async () => {
      mockApiPrivate.get.mockRejectedValue(new Error('Network error'));

      const result = await getCatalogProducts(emptyQuery, 3, 10);

      expect(result).toEqual({
        data: [],
        pagination: { total: 0, page: 3, limit: 10, totalPages: 0 },
      });
    });
  });

  describe('getCatalogFilters', () => {
    it('should request the filter options with the current selection and return the response', async () => {
      const response = {
        total: 5,
        types: [{ value: 'SHOE', count: 5 }],
        categories: [],
        brands: [],
        colors: [],
        usages: [],
        price: { min: 40, max: 158 },
        size: { min: 36, max: 45.5 },
      };
      mockApiPublic.get.mockResolvedValue({ data: response });

      const result = await getCatalogFilters({ ...emptyQuery, color: ['tan'], minSize: 40 });

      expect(mockApiPublic.get).toHaveBeenCalledWith('/products/filters', {
        params: { color: 'tan', minSize: '40' },
      });
      expect(mockApiPrivate.get).not.toHaveBeenCalled();
      expect(result).toEqual(response);
    });

    it('should return an empty panel when the request fails', async () => {
      mockApiPublic.get.mockRejectedValue(new Error('Network error'));

      const result = await getCatalogFilters(emptyQuery);

      expect(result).toEqual({
        total: 0,
        types: [],
        categories: [],
        brands: [],
        colors: [],
        usages: [],
        price: { min: null, max: null },
        size: { min: null, max: null },
      });
    });
  });
});

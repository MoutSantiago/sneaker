import { buildCatalogParams, buildSearchHref, parseCatalogQuery } from './catalog-query';
import type { CatalogQuery } from '@/types';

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

describe('lib/catalog-query', () => {
  describe('parseCatalogQuery', () => {
    it('should return an empty selection with the default sort when there are no params', () => {
      expect(parseCatalogQuery({})).toEqual(emptyQuery);
    });

    it('should split comma-separated values into lists', () => {
      const result = parseCatalogQuery({ brand: 'Nike,Adidas', color: 'black,navy blue' });

      expect(result.brand).toEqual(['Nike', 'Adidas']);
      expect(result.color).toEqual(['black', 'navy blue']);
    });

    it('should accept a repeated param, trim spaces and discard empty and duplicated items', () => {
      const result = parseCatalogQuery({ brand: [' Nike ', 'Adidas,Nike', ''] });

      expect(result.brand).toEqual(['Nike', 'Adidas']);
    });

    it('should ignore product types that do not exist', () => {
      const result = parseCatalogQuery({ type: 'SHOE,BOOT,SOCK' });

      expect(result.type).toEqual(['SHOE', 'SOCK']);
    });

    it('should convert size and price ranges to numbers', () => {
      const result = parseCatalogQuery({
        minSize: '38',
        maxSize: '44.5',
        minPrice: '10',
        maxPrice: '150',
      });

      expect(result.minSize).toBe(38);
      expect(result.maxSize).toBe(44.5);
      expect(result.minPrice).toBe(10);
      expect(result.maxPrice).toBe(150);
    });

    it('should ignore range values that are empty or not a number', () => {
      const result = parseCatalogQuery({ minSize: 'abc', maxSize: '', minPrice: ' ' });

      expect(result.minSize).toBeUndefined();
      expect(result.maxSize).toBeUndefined();
      expect(result.minPrice).toBeUndefined();
    });

    it('should read a valid sort and fall back to the default when it is invalid', () => {
      expect(parseCatalogQuery({ sortBy: 'price', order: 'desc' })).toMatchObject({
        sortBy: 'price',
        order: 'desc',
      });
      expect(parseCatalogQuery({ sortBy: 'stock', order: 'up' })).toMatchObject({
        sortBy: 'model',
        order: 'asc',
      });
    });
  });

  describe('buildCatalogParams', () => {
    it('should return no params for an empty selection', () => {
      expect(buildCatalogParams(emptyQuery)).toEqual({});
    });

    it('should join lists with commas and write ranges as text', () => {
      const result = buildCatalogParams({
        ...emptyQuery,
        brand: ['Nike', 'Adidas'],
        type: ['SHOE'],
        category: ['Running'],
        minSize: 38,
        maxPrice: 150.5,
      });

      expect(result).toEqual({
        brand: 'Nike,Adidas',
        type: 'SHOE',
        category: 'Running',
        minSize: '38',
        maxPrice: '150.5',
      });
    });

    it('should omit the sort when it is the default and write it when it is not', () => {
      expect(buildCatalogParams({ ...emptyQuery, order: 'desc' })).toEqual({ order: 'desc' });
      expect(buildCatalogParams({ ...emptyQuery, sortBy: 'price' })).toEqual({ sortBy: 'price' });
    });

    it('should add page and limit only when they are requested', () => {
      expect(buildCatalogParams(emptyQuery, { page: 2, limit: 15 })).toEqual({
        page: '2',
        limit: '15',
      });
    });

    it('should keep minSize when it is 0 instead of dropping it', () => {
      expect(buildCatalogParams({ ...emptyQuery, minSize: 0 })).toEqual({ minSize: '0' });
    });

    it('should give back the same selection after building and parsing it', () => {
      const query: CatalogQuery = {
        brand: ['Nike', 'New Balance'],
        type: ['SHOE', 'SOCK'],
        color: ['navy blue', 'black'],
        usage: ['running'],
        category: ['Casual'],
        minSize: 38,
        maxSize: 44.5,
        minPrice: 40,
        maxPrice: 150,
        sortBy: 'price',
        order: 'desc',
      };

      expect(parseCatalogQuery(buildCatalogParams(query))).toEqual(query);
    });
  });

  describe('buildSearchHref', () => {
    it('should return the bare catalog path when nothing is selected', () => {
      expect(buildSearchHref(emptyQuery)).toBe('/search');
    });

    it('should put the selection in the query string with readable commas', () => {
      const query: CatalogQuery = {
        ...emptyQuery,
        brand: ['Nike', 'Puma'],
        type: ['SHOE'],
        minPrice: 50,
        sortBy: 'price',
        order: 'desc',
      };

      expect(buildSearchHref(query)).toBe(
        '/search?brand=Nike,Puma&type=SHOE&minPrice=50&sortBy=price&order=desc',
      );
    });

    it('should encode the values that need it', () => {
      expect(buildSearchHref({ ...emptyQuery, color: ['navy blue'] })).toBe(
        '/search?color=navy+blue',
      );
    });

    it('should produce a URL that parseCatalogQuery reads back to the same selection', () => {
      const query: CatalogQuery = {
        ...emptyQuery,
        brand: ['Nike', 'Puma'],
        color: ['navy blue'],
        minSize: 38,
        maxPrice: 150,
        sortBy: 'price',
      };

      const url = new URL(buildSearchHref(query), 'http://localhost');

      expect(parseCatalogQuery(Object.fromEntries(url.searchParams))).toEqual(query);
    });
  });
});

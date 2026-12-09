import {
  buildCatalogParams,
  buildSearchHref,
  getRangeValues,
  getSliderBounds,
  isFilterSelected,
  parseCatalogQuery,
  setRangeValues,
  toggleFilterValue,
} from './catalog-query';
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

    it('should read the search text and trim its spaces', () => {
      expect(parseCatalogQuery({ q: '  nike air ' }).q).toBe('nike air');
    });

    it('should ignore an empty search text', () => {
      expect(parseCatalogQuery({ q: '   ' }).q).toBeUndefined();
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

    it('should include the search text and keep it in the address', () => {
      const query = { ...emptyQuery, q: 'nike air', brand: ['Nike'] };

      expect(buildCatalogParams(query)).toEqual({ q: 'nike air', brand: 'Nike' });
      expect(
        parseCatalogQuery(
          Object.fromEntries(new URLSearchParams(buildSearchHref(query).split('?')[1])),
        ),
      ).toEqual(query);
    });

    it('should not include an empty search text', () => {
      expect(buildCatalogParams({ ...emptyQuery, q: undefined })).toEqual({});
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

  describe('isFilterSelected', () => {
    it('should tell whether a value is selected in a group', () => {
      const query: CatalogQuery = { ...emptyQuery, brand: ['Nike'], type: ['SHOE'] };

      expect(isFilterSelected(query, 'brand', 'Nike')).toBe(true);
      expect(isFilterSelected(query, 'brand', 'Puma')).toBe(false);
      expect(isFilterSelected(query, 'type', 'SHOE')).toBe(true);
      expect(isFilterSelected(query, 'color', 'black')).toBe(false);
    });
  });

  describe('toggleFilterValue', () => {
    it('should add a value that is not selected', () => {
      const result = toggleFilterValue(emptyQuery, 'brand', 'Nike');

      expect(result.brand).toEqual(['Nike']);
    });

    it('should keep the values that were already selected when adding another', () => {
      const result = toggleFilterValue({ ...emptyQuery, brand: ['Nike'] }, 'brand', 'Puma');

      expect(result.brand).toEqual(['Nike', 'Puma']);
    });

    it('should remove a value that is already selected', () => {
      const result = toggleFilterValue({ ...emptyQuery, brand: ['Nike', 'Puma'] }, 'brand', 'Nike');

      expect(result.brand).toEqual(['Puma']);
    });

    it('should not touch the other groups or the sort', () => {
      const query: CatalogQuery = {
        ...emptyQuery,
        color: ['black'],
        sortBy: 'price',
        order: 'desc',
      };

      const result = toggleFilterValue(query, 'usage', 'running');

      expect(result).toEqual({ ...query, usage: ['running'] });
    });

    it('should not modify the original selection', () => {
      const query: CatalogQuery = { ...emptyQuery, brand: ['Nike'] };

      toggleFilterValue(query, 'brand', 'Puma');

      expect(query.brand).toEqual(['Nike']);
    });

    it('should toggle product types', () => {
      const added = toggleFilterValue(emptyQuery, 'type', 'SHOE');
      const removed = toggleFilterValue(added, 'type', 'SHOE');

      expect(added.type).toEqual(['SHOE']);
      expect(removed.type).toEqual([]);
    });

    it('should ignore a product type that does not exist', () => {
      const result = toggleFilterValue(emptyQuery, 'type', 'HACK');

      expect(result).toBe(emptyQuery);
    });
  });

  describe('getRangeValues and setRangeValues', () => {
    it('should read the limits of each range', () => {
      const query: CatalogQuery = {
        ...emptyQuery,
        minPrice: 50,
        maxPrice: 120,
        minSize: 38,
        maxSize: 44,
      };

      expect(getRangeValues(query, 'price')).toEqual({ min: 50, max: 120 });
      expect(getRangeValues(query, 'size')).toEqual({ min: 38, max: 44 });
    });

    it('should change only the limits of the given range', () => {
      const query: CatalogQuery = { ...emptyQuery, minSize: 38, brand: ['Nike'] };

      const result = setRangeValues(query, 'price', 50, 120);

      expect(result).toEqual({ ...query, minPrice: 50, maxPrice: 120 });
    });

    it('should remove a limit when no value is given', () => {
      const query: CatalogQuery = { ...emptyQuery, minSize: 38, maxSize: 44 };

      const result = setRangeValues(query, 'size', undefined, 44);

      expect(result.minSize).toBeUndefined();
      expect(result.maxSize).toBe(44);
    });

    it('should not modify the original selection', () => {
      const query: CatalogQuery = { ...emptyQuery, minPrice: 50 };

      setRangeValues(query, 'price', 60, 90);

      expect(query.minPrice).toBe(50);
    });
  });

  describe('getSliderBounds', () => {
    it('should round the price bounds outwards', () => {
      expect(getSliderBounds('price', { min: 40.42, max: 158.69 })).toEqual({
        min: 40,
        max: 159,
        step: 1,
      });
    });

    it('should keep the size bounds and move in half steps', () => {
      expect(getSliderBounds('size', { min: 36, max: 45.5 })).toEqual({
        min: 36,
        max: 45.5,
        step: 0.5,
      });
    });

    it('should return null when there is no data', () => {
      expect(getSliderBounds('price', { min: null, max: null })).toBeNull();
    });

    it('should return null when every product has the same value', () => {
      expect(getSliderBounds('size', { min: 40, max: 40 })).toBeNull();
    });
  });
});

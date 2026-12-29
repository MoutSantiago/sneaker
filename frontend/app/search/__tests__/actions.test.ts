import { loadMoreProducts } from '../actions';
import { getCatalogProducts } from '@/lib/api/products';
import type { CatalogResponse } from '@/types';

jest.mock('@/lib/api/products', () => ({ getCatalogProducts: jest.fn() }));

const mockGetCatalogProducts = getCatalogProducts as jest.MockedFunction<typeof getCatalogProducts>;

const emptyPage: CatalogResponse = {
  data: [],
  pagination: { total: 0, page: 1, limit: 15, totalPages: 0 },
};

describe('loadMoreProducts', () => {
  beforeEach(() => {
    mockGetCatalogProducts.mockResolvedValue(emptyPage);
  });

  it('pide la página indicada con los filtros recibidos', async () => {
    await loadMoreProducts({ brand: 'Nike,Puma', sortBy: 'price', order: 'desc' }, 2);

    expect(mockGetCatalogProducts).toHaveBeenCalledWith(
      expect.objectContaining({ brand: ['Nike', 'Puma'], sortBy: 'price', order: 'desc' }),
      2,
      24,
    );
  });

  it('devuelve lo que responde la API', async () => {
    const page: CatalogResponse = {
      data: [],
      pagination: { total: 30, page: 2, limit: 15, totalPages: 2 },
    };
    mockGetCatalogProducts.mockResolvedValue(page);

    await expect(loadMoreProducts({}, 2)).resolves.toBe(page);
  });

  it.each([0, -3, 1.5, NaN])('usa la página 1 si la página es inválida (%s)', async (page) => {
    await loadMoreProducts({}, page);

    expect(mockGetCatalogProducts).toHaveBeenCalledWith(expect.anything(), 1, 24);
  });

  it('ignora los valores inválidos de los filtros', async () => {
    await loadMoreProducts({ type: 'HACK', brand: 'Nike' }, 2);

    expect(mockGetCatalogProducts).toHaveBeenCalledWith(
      expect.objectContaining({ brand: ['Nike'], type: [] }),
      2,
      24,
    );
  });

  it('no falla si los parámetros no son un objeto', async () => {
    await loadMoreProducts(null as unknown as Record<string, string>, 2);

    expect(mockGetCatalogProducts).toHaveBeenCalledWith(
      expect.objectContaining({ brand: [], sortBy: 'model', order: 'asc' }),
      2,
      24,
    );
  });
});

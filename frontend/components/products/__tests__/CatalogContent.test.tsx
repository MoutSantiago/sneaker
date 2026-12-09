import { render, screen, cleanup } from '@testing-library/react';
import CatalogContent from '../CatalogContent';
import { getCatalogFilters, getCatalogProducts } from '@/lib/api/products';
import type { CatalogFiltersResponse, CatalogProduct, CatalogResponse } from '@/types';

jest.mock('@/lib/api/products', () => ({
  getCatalogProducts: jest.fn(),
  getCatalogFilters: jest.fn(),
}));
jest.mock('@/app/search/actions', () => ({ loadMoreProducts: jest.fn() }));

const mockProducts = getCatalogProducts as jest.MockedFunction<typeof getCatalogProducts>;
const mockFilters = getCatalogFilters as jest.MockedFunction<typeof getCatalogFilters>;

const makeProduct = (id: number): CatalogProduct => ({
  id,
  model: `Modelo ${id}`,
  description: null,
  price: '100.00',
  type: 'SHOE',
  material: null,
  brand_id: 1,
  image: { width: 600, height: 600, url: `/img-${id}.jpg` },
});

const makePage = (ids: number[]): CatalogResponse => ({
  data: ids.map(makeProduct),
  pagination: { total: ids.length, page: 1, limit: 15, totalPages: 1 },
});

const filters: CatalogFiltersResponse = {
  total: 2,
  types: [{ value: 'SHOE', count: 2 }],
  categories: [],
  brands: [{ value: 'Nike', count: 2 }],
  colors: [],
  usages: [],
  price: { min: null, max: null },
  size: { min: null, max: null },
};

/**
 * Renderiza el componente de servidor con los parámetros de URL indicados.
 *
 * @param params - Parámetros de la URL.
 */
async function renderContent(params: Record<string, string | string[] | undefined> = {}) {
  render(await CatalogContent({ searchParams: Promise.resolve(params) }));
}

describe('CatalogContent', () => {
  beforeEach(() => {
    mockProducts.mockResolvedValue(makePage([1, 2]));
    mockFilters.mockResolvedValue(filters);
  });

  afterEach(() => {
    cleanup();
  });

  it('muestra la cantidad de resultados y una tarjeta por producto', async () => {
    await renderContent();

    expect(screen.getByTestId('catalog-count')).toHaveTextContent('2 resultados');
    expect(screen.getAllByTestId('product-card')).toHaveLength(2);
  });

  it('usa el singular cuando hay un solo resultado', async () => {
    mockProducts.mockResolvedValue(makePage([1]));

    await renderContent();

    expect(screen.getByTestId('catalog-count')).toHaveTextContent('1 resultado');
    expect(screen.getByTestId('catalog-count')).not.toHaveTextContent('1 resultados');
  });

  it('pide productos y filtros con la selección de la URL', async () => {
    await renderContent({ type: 'SHOE', brand: 'Nike' });

    const expected = expect.objectContaining({ type: ['SHOE'], brand: ['Nike'] });
    expect(mockProducts).toHaveBeenCalledWith(expected);
    expect(mockFilters).toHaveBeenCalledWith(expected);
  });

  it('ignora los parámetros inválidos de la URL', async () => {
    await renderContent({ type: 'HACK', minPrice: 'abc' });

    expect(mockProducts).toHaveBeenCalledWith(expect.objectContaining({ type: [] }));
  });

  it('muestra los chips con los contadores de la API', async () => {
    await renderContent();

    expect(screen.getByTestId('type-chip-shoes')).toHaveTextContent('ZAPATILLAS [2]');
  });

  it('muestra el mensaje de sin resultados', async () => {
    mockProducts.mockResolvedValue(makePage([]));

    await renderContent({ brand: 'Inexistente' });

    expect(screen.getByTestId('catalog-count')).toHaveTextContent('0 resultados');
    expect(screen.getByTestId('product-grid-empty')).toBeInTheDocument();
  });

  it('muestra el panel de filtros con las opciones de la API', async () => {
    await renderContent({ brand: 'Nike' });

    expect(screen.getByTestId('filters-panel')).toBeInTheDocument();
    expect(screen.getByLabelText('Nike')).toBeChecked();
  });

  it('muestra el selector de orden con la opción de la URL', async () => {
    await renderContent({ sortBy: 'price', order: 'desc' });

    expect(screen.getByTestId('sort-select')).toHaveValue('price-desc');
  });

  it('muestra el botón de filtros y el buscador con el texto de la URL', async () => {
    await renderContent({ q: 'nike' });

    expect(screen.getByTestId('filters-toggle')).toBeInTheDocument();
    expect(screen.getByTestId('header-search-input')).toHaveValue('nike');
  });

  it('pide productos y filtros con el texto de búsqueda', async () => {
    await renderContent({ q: 'nike' });

    const expected = expect.objectContaining({ q: 'nike' });
    expect(mockProducts).toHaveBeenCalledWith(expected);
    expect(mockFilters).toHaveBeenCalledWith(expected);
  });
});

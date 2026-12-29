import { render, screen, cleanup } from '@testing-library/react';
import CatalogContent from '../CatalogContent';
import { getCatalogFilters, getCatalogProducts } from '@/lib/api/products';
import type { CatalogFiltersResponse, CatalogProduct, CatalogResponse } from '@/types';
import { useSearchParams } from 'next/navigation';

jest.mock('@/lib/api/products', () => ({
  getCatalogProducts: jest.fn(),
  getCatalogFilters: jest.fn(),
}));
jest.mock('@/app/search/actions', () => ({ loadMoreProducts: jest.fn() }));
jest.mock('next/navigation', () => ({
  useSearchParams: jest.fn(),
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn().mockResolvedValue(undefined),
    back: jest.fn(),
    locale: undefined,
  }),
  usePathname: jest.fn().mockReturnValue('/'),
}));

const mockProducts = getCatalogProducts as jest.MockedFunction<typeof getCatalogProducts>;
const mockFilters = getCatalogFilters as jest.MockedFunction<typeof getCatalogFilters>;
const mockUseSearchParams = useSearchParams as jest.MockedFunction<typeof useSearchParams>;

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
 * Renderiza el componente con los parámetros de URL indicados.
 *
 * @param params - Parámetros de la URL (clave → valor o lista de valores).
 */
function renderContent(params: Record<string, string | string[]> = {}) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      value.forEach((v) => searchParams.append(key, v));
    } else {
      searchParams.set(key, value);
    }
  }
  mockUseSearchParams.mockReturnValue(
    searchParams as unknown as ReturnType<typeof useSearchParams>,
  );
  return render(<CatalogContent />);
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
    renderContent();

    const count = await screen.findByTestId('catalog-count');
    expect(count).toHaveTextContent('2 resultados');
    const cards = await screen.findAllByTestId('product-card');
    expect(cards).toHaveLength(2);
  });

  it('usa el singular cuando hay un solo resultado', async () => {
    mockProducts.mockResolvedValue(makePage([1]));

    renderContent();

    const count = await screen.findByTestId('catalog-count');
    expect(count).toHaveTextContent('1 resultado');
    expect(count).not.toHaveTextContent('1 resultados');
  });

  it('pide productos y filtros con la selección de la URL (sin el tipo, que se filtra en cliente)', async () => {
    renderContent({ type: 'SHOE', brand: 'Nike' });

    await screen.findByTestId('catalog-count');
    const expected = expect.objectContaining({ type: [], brand: ['Nike'] });
    expect(mockProducts).toHaveBeenCalledWith(expected);
    expect(mockFilters).toHaveBeenCalledWith(expected);
  });

  it('ignora los parámetros inválidos de la URL', async () => {
    renderContent({ type: 'HACK', minPrice: 'abc' });

    await screen.findByTestId('catalog-count');
    expect(mockProducts).toHaveBeenCalledWith(expect.objectContaining({ type: [] }));
  });

  it('muestra los chips con los contadores de la API', async () => {
    renderContent();

    await screen.findByTestId('type-chip-shoes');
    expect(screen.getByTestId('type-chip-shoes')).toHaveTextContent('ZAPATILLAS [2]');
  });

  it('muestra el mensaje de sin resultados', async () => {
    mockProducts.mockResolvedValue(makePage([]));

    renderContent({ brand: 'Inexistente' });

    const count = await screen.findByTestId('catalog-count');
    expect(count).toHaveTextContent('0 resultados');
    await screen.findByTestId('product-grid-empty');
  });

  it('muestra el panel de filtros con las opciones de la API', async () => {
    renderContent({ brand: 'Nike' });

    await screen.findByTestId('filters-panel');
    expect(screen.getByLabelText('Nike')).toBeChecked();
  });

  it('muestra el selector de orden con la opción de la URL', async () => {
    renderContent({ sortBy: 'price', order: 'desc' });

    await screen.findByTestId('sort-select');
    expect(screen.getByTestId('sort-select')).toHaveValue('price-desc');
  });

  it('muestra el botón de filtros y el buscador con el texto de la URL', async () => {
    renderContent({ q: 'nike' });

    await screen.findByTestId('filters-toggle');
    expect(screen.getByTestId('header-search-input')).toHaveValue('nike');
  });

  it('pide productos y filtros con el texto de búsqueda', async () => {
    renderContent({ q: 'nike' });

    await screen.findByTestId('catalog-count');
    const expected = expect.objectContaining({ q: 'nike' });
    expect(mockProducts).toHaveBeenCalledWith(expected);
    expect(mockFilters).toHaveBeenCalledWith(expected);
  });
});

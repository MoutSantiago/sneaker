import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import ProductGrid from '../ProductGrid';
import { loadMoreProducts } from '@/app/search/actions';
import type { CatalogProduct, CatalogQuery, CatalogResponse } from '@/types';

jest.mock('@/app/search/actions', () => ({ loadMoreProducts: jest.fn() }));

const mockLoadMore = loadMoreProducts as jest.MockedFunction<typeof loadMoreProducts>;

const query: CatalogQuery = {
  brand: ['Nike'],
  type: [],
  color: [],
  usage: [],
  category: [],
  sortBy: 'model',
  order: 'asc',
};

const makeProduct = (id: number): CatalogProduct => ({
  id,
  model: `Modelo ${id}`,
  description: null,
  price: '100.00',
  type: 'SHOE',
  material: null,
  brand_id: 1,
  image: { width: 600, height: 600, url: `/img-${id}.jpg` },
  color: 'black',
  colors: ['black', 'white'],
});

const makePage = (ids: number[], page: number, totalPages: number): CatalogResponse => ({
  data: ids.map(makeProduct),
  pagination: { total: 4, page, limit: 2, totalPages },
});

describe('ProductGrid', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra una tarjeta por producto con nombre y precio', () => {
    render(<ProductGrid initial={makePage([1, 2], 1, 1)} query={query} />);

    expect(screen.getAllByTestId('product-card')).toHaveLength(2);
    expect(screen.getAllByTestId('product-card-title')[0]).toHaveTextContent('Modelo 1');
    expect(screen.getAllByTestId('product-card-original-price')[0]).toHaveTextContent('$100');
  });

  it('muestra los colores de cada producto en la tarjeta', () => {
    render(<ProductGrid initial={makePage([1], 1, 1)} query={query} />);

    expect(screen.getByTestId('product-card-color-0')).toBeInTheDocument();
    expect(screen.getByTestId('product-card-color-1')).toBeInTheDocument();
    expect(screen.queryByTestId('product-card-color-2')).not.toBeInTheDocument();
  });

  it('muestra "Cargar más" si hay más páginas', () => {
    render(<ProductGrid initial={makePage([1, 2], 1, 2)} query={query} />);

    expect(screen.getByTestId('product-grid-load-more')).toBeInTheDocument();
  });

  it('no muestra "Cargar más" si es la última página', () => {
    render(<ProductGrid initial={makePage([1, 2], 1, 1)} query={query} />);

    expect(screen.queryByTestId('product-grid-load-more')).not.toBeInTheDocument();
  });

  it('muestra un mensaje si no hay productos', () => {
    render(<ProductGrid initial={makePage([], 1, 0)} query={query} />);

    expect(screen.getByTestId('product-grid-empty')).toBeInTheDocument();
    expect(screen.queryByTestId('product-grid')).not.toBeInTheDocument();
  });

  it('agrega los productos de la página siguiente al tocar "Cargar más"', async () => {
    mockLoadMore.mockResolvedValue(makePage([3, 4], 2, 2));
    render(<ProductGrid initial={makePage([1, 2], 1, 2)} query={query} />);

    fireEvent.click(screen.getByTestId('product-grid-load-more'));

    await waitFor(() => expect(screen.getAllByTestId('product-card')).toHaveLength(4));
    expect(mockLoadMore).toHaveBeenCalledWith({ brand: 'Nike' }, 2);
    expect(screen.queryByTestId('product-grid-load-more')).not.toBeInTheDocument();
  });

  it('avisa del error y conserva el botón si la API devuelve una página vacía', async () => {
    mockLoadMore.mockResolvedValue(makePage([], 2, 0));
    render(<ProductGrid initial={makePage([1, 2], 1, 2)} query={query} />);

    fireEvent.click(screen.getByTestId('product-grid-load-more'));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getAllByTestId('product-card')).toHaveLength(2);
    expect(screen.getByTestId('product-grid-load-more')).toBeInTheDocument();
  });

  it('avisa del error si la Server Action falla', async () => {
    mockLoadMore.mockRejectedValue(new Error('fallo de red'));
    render(<ProductGrid initial={makePage([1, 2], 1, 2)} query={query} />);

    fireEvent.click(screen.getByTestId('product-grid-load-more'));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getAllByTestId('product-card')).toHaveLength(2);
  });
});

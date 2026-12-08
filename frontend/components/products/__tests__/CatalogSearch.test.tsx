import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import CatalogSearch from '../CatalogSearch';
import type { CatalogQuery } from '@/types';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const emptyQuery: CatalogQuery = {
  brand: [],
  type: [],
  color: [],
  usage: [],
  category: [],
  sortBy: 'model',
  order: 'asc',
};

describe('CatalogSearch', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra el texto de búsqueda actual', () => {
    render(<CatalogSearch query={{ ...emptyQuery, q: 'nike' }} />);

    expect(screen.getByTestId('header-search-input')).toHaveValue('nike');
  });

  it('busca el texto escrito y lo pone en la URL', () => {
    render(<CatalogSearch query={emptyQuery} />);

    fireEvent.change(screen.getByTestId('header-search-input'), { target: { value: ' air max ' } });
    fireEvent.submit(screen.getByTestId('header-search'));

    expect(mockPush).toHaveBeenCalledWith('/search?q=air+max', { scroll: false });
  });

  it('conserva los filtros y el orden al buscar', () => {
    render(<CatalogSearch query={{ ...emptyQuery, brand: ['Nike'], sortBy: 'price' }} />);

    fireEvent.change(screen.getByTestId('header-search-input'), { target: { value: 'air' } });
    fireEvent.submit(screen.getByTestId('header-search'));

    expect(mockPush).toHaveBeenCalledWith('/search?q=air&brand=Nike&sortBy=price', {
      scroll: false,
    });
  });

  it('quita la búsqueda de la URL si se envía vacío y conserva los filtros', () => {
    render(<CatalogSearch query={{ ...emptyQuery, q: 'nike', brand: ['Nike'] }} />);

    fireEvent.change(screen.getByTestId('header-search-input'), { target: { value: '   ' } });
    fireEvent.submit(screen.getByTestId('header-search'));

    expect(mockPush).toHaveBeenCalledWith('/search?brand=Nike', { scroll: false });
  });
});

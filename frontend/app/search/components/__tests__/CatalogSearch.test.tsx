import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import CatalogSearch from '../CatalogSearch';
import type { CatalogQuery } from '@/types';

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
    const onSearch = jest.fn();
    render(<CatalogSearch query={{ ...emptyQuery, q: 'nike' }} onSearch={onSearch} />);

    expect(screen.getByTestId('header-search-input')).toHaveValue('nike');
  });

  it('avisó al padre con el texto escrito', () => {
    const onSearch = jest.fn();
    render(<CatalogSearch query={emptyQuery} onSearch={onSearch} />);

    fireEvent.change(screen.getByTestId('header-search-input'), {
      target: { value: ' air max ' },
    });
    fireEvent.submit(screen.getByTestId('header-search'));

    expect(onSearch).toHaveBeenCalledWith('air max');
  });

  it('conserva los demás filtros al buscar', () => {
    const onSearch = jest.fn();
    render(
      <CatalogSearch
        query={{ ...emptyQuery, brand: ['Nike'], sortBy: 'price' }}
        onSearch={onSearch}
      />,
    );

    fireEvent.change(screen.getByTestId('header-search-input'), {
      target: { value: 'air' },
    });
    fireEvent.submit(screen.getByTestId('header-search'));

    expect(onSearch).toHaveBeenCalledWith('air');
  });

  it('avisó con undefined si se envía vacío', () => {
    const onSearch = jest.fn();
    render(
      <CatalogSearch
        query={{ ...emptyQuery, q: 'nike', brand: ['Nike'] }}
        onSearch={onSearch}
      />,
    );

    fireEvent.change(screen.getByTestId('header-search-input'), {
      target: { value: '   ' },
    });
    fireEvent.submit(screen.getByTestId('header-search'));

    expect(onSearch).toHaveBeenCalledWith(undefined);
  });
});

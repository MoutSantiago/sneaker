import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import SortSelect from '../SortSelect';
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

describe('SortSelect', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra la etiqueta y las cuatro opciones de orden', () => {
    render(<SortSelect query={emptyQuery} />);

    expect(screen.getByLabelText('Ordenar por')).toBeInTheDocument();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Nombre: A-Z',
      'Nombre: Z-A',
      'Precio: menor a mayor',
      'Precio: mayor a menor',
    ]);
  });

  it('elige la opción que corresponde al orden actual', () => {
    const { rerender } = render(<SortSelect query={emptyQuery} />);
    expect(screen.getByTestId('sort-select')).toHaveValue('model-asc');

    rerender(<SortSelect query={{ ...emptyQuery, sortBy: 'price', order: 'desc' }} />);
    expect(screen.getByTestId('sort-select')).toHaveValue('price-desc');
  });

  it('pone el orden en la URL al elegir una opción', () => {
    render(<SortSelect query={emptyQuery} />);
    const select = screen.getByTestId('sort-select');

    fireEvent.change(select, { target: { value: 'price-asc' } });
    expect(mockPush).toHaveBeenLastCalledWith('/search?sortBy=price', { scroll: false });

    fireEvent.change(select, { target: { value: 'price-desc' } });
    expect(mockPush).toHaveBeenLastCalledWith('/search?sortBy=price&order=desc', {
      scroll: false,
    });

    fireEvent.change(select, { target: { value: 'model-desc' } });
    expect(mockPush).toHaveBeenLastCalledWith('/search?order=desc', { scroll: false });
  });

  it('conserva los filtros al cambiar el orden', () => {
    render(<SortSelect query={{ ...emptyQuery, brand: ['Nike'] }} />);

    fireEvent.change(screen.getByTestId('sort-select'), { target: { value: 'model-desc' } });

    expect(mockPush).toHaveBeenCalledWith('/search?brand=Nike&order=desc', { scroll: false });
  });

  it('quita el orden de la URL al volver al orden por defecto', () => {
    render(<SortSelect query={{ ...emptyQuery, sortBy: 'price', order: 'desc' }} />);

    fireEvent.change(screen.getByTestId('sort-select'), { target: { value: 'model-asc' } });

    expect(mockPush).toHaveBeenCalledWith('/search', { scroll: false });
  });
});

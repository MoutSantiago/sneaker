import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import SortSelect from '../SortSelect';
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

describe('SortSelect', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra la etiqueta y las cuatro opciones de orden', () => {
    const onChange = jest.fn();
    render(<SortSelect query={emptyQuery} onChange={onChange} />);

    expect(screen.getByLabelText('Ordenar por')).toBeInTheDocument();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Nombre: A-Z',
      'Nombre: Z-A',
      'Precio: menor a mayor',
      'Precio: mayor a menor',
    ]);
  });

  it('elige la opción que corresponde al orden actual', () => {
    const onChange = jest.fn();
    const { rerender } = render(<SortSelect query={emptyQuery} onChange={onChange} />);
    expect(screen.getByTestId('sort-select')).toHaveValue('model-asc');

    rerender(
      <SortSelect query={{ ...emptyQuery, sortBy: 'price', order: 'desc' }} onChange={onChange} />,
    );
    expect(screen.getByTestId('sort-select')).toHaveValue('price-desc');
  });

  it('avisó al padre con el nuevo orden al elegir una opción', () => {
    const onChange = jest.fn();
    render(<SortSelect query={emptyQuery} onChange={onChange} />);
    const select = screen.getByTestId('sort-select');

    fireEvent.change(select, { target: { value: 'price-asc' } });
    expect(onChange).toHaveBeenLastCalledWith('price', 'asc');

    fireEvent.change(select, { target: { value: 'price-desc' } });
    expect(onChange).toHaveBeenLastCalledWith('price', 'desc');

    fireEvent.change(select, { target: { value: 'model-desc' } });
    expect(onChange).toHaveBeenLastCalledWith('model', 'desc');
  });

  it('conserva los demás filtros al cambiar el orden', () => {
    const onChange = jest.fn();
    render(<SortSelect query={{ ...emptyQuery, brand: ['Nike'] }} onChange={onChange} />);

    fireEvent.change(screen.getByTestId('sort-select'), { target: { value: 'model-desc' } });

    expect(onChange).toHaveBeenCalledWith('model', 'desc');
  });

  it('vuelve al orden por defecto al elegir la opción por defecto', () => {
    const onChange = jest.fn();
    render(
      <SortSelect query={{ ...emptyQuery, sortBy: 'price', order: 'desc' }} onChange={onChange} />,
    );

    fireEvent.change(screen.getByTestId('sort-select'), { target: { value: 'model-asc' } });

    expect(onChange).toHaveBeenCalledWith('model', 'asc');
  });
});

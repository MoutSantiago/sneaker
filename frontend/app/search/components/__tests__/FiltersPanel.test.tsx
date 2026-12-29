import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import FiltersPanel from '../FiltersPanel';
import type { CatalogFiltersResponse, CatalogQuery } from '@/types';

const emptyQuery: CatalogQuery = {
  brand: [],
  type: [],
  color: [],
  usage: [],
  category: [],
  sortBy: 'model',
  order: 'asc',
};

const filters: CatalogFiltersResponse = {
  total: 40,
  types: [
    { value: 'SHOE', count: 40 },
    { value: 'SOCK', count: 0 },
  ],
  categories: [{ value: 'Running', count: 10 }],
  brands: [
    { value: 'Nike', count: 12 },
    { value: 'Puma', count: 0 },
  ],
  colors: [
    { value: 'black', count: 7 },
    { value: 'navy-blue', count: 3 },
  ],
  usages: [{ value: 'training', count: 9 }],
  price: { min: 40, max: 160 },
  size: { min: 36, max: 45.5 },
};

describe('FiltersPanel', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra los cuatro grupos con los títulos del diseño', () => {
    const onChange = jest.fn();
    render(<FiltersPanel query={emptyQuery} filters={filters} onChange={onChange} />);

    for (const title of ['Colores', 'Marcas', 'Usos', 'Tipos']) {
      expect(screen.getByRole('group', { name: title })).toBeInTheDocument();
    }
  });

  it('muestra los nombres traducidos y los contadores', () => {
    const onChange = jest.fn();
    render(<FiltersPanel query={emptyQuery} filters={filters} onChange={onChange} />);

    expect(screen.getByLabelText('Negro')).toBeInTheDocument();
    expect(screen.getByLabelText('Azul marino')).toBeInTheDocument();
    expect(screen.getByLabelText('Entrenamiento')).toBeInTheDocument();
    expect(within(screen.getByTestId('filter-group-brand')).getByText('12')).toBeInTheDocument();
  });

  it('no muestra un grupo sin opciones', () => {
    const onChange = jest.fn();
    render(
      <FiltersPanel query={emptyQuery} filters={{ ...filters, usages: [] }} onChange={onChange} />,
    );

    expect(screen.queryByRole('group', { name: 'Usos' })).not.toBeInTheDocument();
  });

  it('marca las opciones de la selección actual', () => {
    const onChange = jest.fn();
    render(
      <FiltersPanel
        query={{ ...emptyQuery, brand: ['Nike'] }}
        filters={filters}
        onChange={onChange}
      />,
    );

    expect(screen.getByLabelText('Nike')).toBeChecked();
    expect(screen.getByLabelText('Puma')).not.toBeChecked();
  });

  it('deshabilita las opciones sin productos, salvo que estén elegidas', () => {
    const onChange = jest.fn();
    const { rerender } = render(
      <FiltersPanel query={emptyQuery} filters={filters} onChange={onChange} />,
    );
    expect(screen.getByLabelText('Puma')).toBeDisabled();

    rerender(
      <FiltersPanel
        query={{ ...emptyQuery, brand: ['Puma'] }}
        filters={filters}
        onChange={onChange}
      />,
    );
    expect(screen.getByLabelText('Puma')).toBeEnabled();
  });

  it('avisó al padre con el filtro al tildar una opción', () => {
    const onChange = jest.fn();
    render(<FiltersPanel query={emptyQuery} filters={filters} onChange={onChange} />);

    fireEvent.click(screen.getByLabelText('Nike'));

    expect(onChange).toHaveBeenCalledWith({ ...emptyQuery, brand: ['Nike'] });
  });

  it('saca el filtro al destildar una opción', () => {
    const onChange = jest.fn();
    render(
      <FiltersPanel
        query={{ ...emptyQuery, brand: ['Nike', 'Puma'] }}
        filters={filters}
        onChange={onChange}
      />,
    );

    fireEvent.click(screen.getByLabelText('Nike'));

    expect(onChange).toHaveBeenCalledWith({ ...emptyQuery, brand: ['Puma'] });
  });

  it('conserva los demás filtros y el orden', () => {
    const onChange = jest.fn();
    const query: CatalogQuery = { ...emptyQuery, color: ['black'], sortBy: 'price' };
    render(<FiltersPanel query={query} filters={filters} onChange={onChange} />);

    fireEvent.click(screen.getByLabelText('Nike'));

    expect(onChange).toHaveBeenCalledWith({
      ...query,
      brand: ['Nike'],
    });
  });

  it('usa el parámetro correcto en cada grupo', () => {
    const onChange = jest.fn();
    render(<FiltersPanel query={emptyQuery} filters={filters} onChange={onChange} />);

    fireEvent.click(within(screen.getByTestId('filter-group-category')).getByLabelText('Running'));
    expect(onChange).toHaveBeenLastCalledWith({ ...emptyQuery, category: ['Running'] });

    fireEvent.click(screen.getByLabelText('Entrenamiento'));
    expect(onChange).toHaveBeenLastCalledWith({ ...emptyQuery, usage: ['training'] });
  });

  it('muestra los rangos de precio y talle con la cantidad de productos', () => {
    const onChange = jest.fn();
    render(<FiltersPanel query={emptyQuery} filters={filters} onChange={onChange} />);

    expect(screen.getByRole('group', { name: 'Precio' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Talle' })).toBeInTheDocument();
    expect(screen.getAllByText('40 productos encontrados')).toHaveLength(2);
  });

  it('no muestra un rango sin datos', () => {
    const onChange = jest.fn();
    const noPrice = { ...filters, price: { min: null, max: null } };
    render(<FiltersPanel query={emptyQuery} filters={noPrice} onChange={onChange} />);

    expect(screen.queryByRole('group', { name: 'Precio' })).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Talle' })).toBeInTheDocument();
  });

  it('avisó al padre con el precio al soltar el slider', () => {
    const onChange = jest.fn();
    render(<FiltersPanel query={emptyQuery} filters={filters} onChange={onChange} />);
    const low = screen.getByLabelText('Precio mínimo');

    fireEvent.change(low, { target: { value: '60' } });
    fireEvent.pointerUp(low);

    expect(onChange).toHaveBeenCalledWith({ ...emptyQuery, minPrice: 60 });
  });

  it('avisó al padre con el talle y conserva los demás filtros', () => {
    const onChange = jest.fn();
    render(
      <FiltersPanel
        query={{ ...emptyQuery, brand: ['Nike'] }}
        filters={filters}
        onChange={onChange}
      />,
    );
    const high = screen.getByLabelText('Talle máximo');

    fireEvent.change(high, { target: { value: '42' } });
    fireEvent.pointerUp(high);

    expect(onChange).toHaveBeenCalledWith({ ...emptyQuery, brand: ['Nike'], maxSize: 42 });
  });
});

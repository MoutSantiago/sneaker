import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import FiltersPanel from '../FiltersPanel';
import type { CatalogFiltersResponse, CatalogQuery } from '@/types';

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

  it('muestra los cinco grupos con los títulos del diseño', () => {
    render(<FiltersPanel query={emptyQuery} filters={filters} />);

    for (const title of ['Colores', 'Marcas', 'Usos', 'Tipos', 'Artículos']) {
      expect(screen.getByRole('group', { name: title })).toBeInTheDocument();
    }
  });

  it('muestra los nombres traducidos y los contadores', () => {
    render(<FiltersPanel query={emptyQuery} filters={filters} />);

    expect(screen.getByLabelText('Negro')).toBeInTheDocument();
    expect(screen.getByLabelText('Azul marino')).toBeInTheDocument();
    expect(screen.getByLabelText('Entrenamiento')).toBeInTheDocument();
    expect(screen.getByLabelText('Zapatillas')).toBeInTheDocument();
    expect(within(screen.getByTestId('filter-group-brand')).getByText('12')).toBeInTheDocument();
  });

  it('no muestra un grupo sin opciones', () => {
    render(<FiltersPanel query={emptyQuery} filters={{ ...filters, usages: [] }} />);

    expect(screen.queryByRole('group', { name: 'Usos' })).not.toBeInTheDocument();
  });

  it('marca las opciones de la selección actual', () => {
    render(<FiltersPanel query={{ ...emptyQuery, brand: ['Nike'] }} filters={filters} />);

    expect(screen.getByLabelText('Nike')).toBeChecked();
    expect(screen.getByLabelText('Puma')).not.toBeChecked();
  });

  it('deshabilita las opciones sin productos, salvo que estén elegidas', () => {
    const { rerender } = render(<FiltersPanel query={emptyQuery} filters={filters} />);
    expect(screen.getByLabelText('Puma')).toBeDisabled();

    rerender(<FiltersPanel query={{ ...emptyQuery, brand: ['Puma'] }} filters={filters} />);
    expect(screen.getByLabelText('Puma')).toBeEnabled();
  });

  it('agrega el filtro a la URL al tildar una opción', () => {
    render(<FiltersPanel query={emptyQuery} filters={filters} />);

    fireEvent.click(screen.getByLabelText('Nike'));

    expect(mockPush).toHaveBeenCalledWith('/search?brand=Nike', { scroll: false });
  });

  it('saca el filtro de la URL al destildar una opción', () => {
    render(<FiltersPanel query={{ ...emptyQuery, brand: ['Nike', 'Puma'] }} filters={filters} />);

    fireEvent.click(screen.getByLabelText('Nike'));

    expect(mockPush).toHaveBeenCalledWith('/search?brand=Puma', { scroll: false });
  });

  it('conserva los demás filtros y el orden', () => {
    const query: CatalogQuery = { ...emptyQuery, color: ['black'], sortBy: 'price' };
    render(<FiltersPanel query={query} filters={filters} />);

    fireEvent.click(screen.getByLabelText('Nike'));

    expect(mockPush).toHaveBeenCalledWith('/search?brand=Nike&color=black&sortBy=price', {
      scroll: false,
    });
  });

  it('usa el parámetro correcto en cada grupo', () => {
    render(<FiltersPanel query={emptyQuery} filters={filters} />);

    fireEvent.click(screen.getByLabelText('Zapatillas'));
    expect(mockPush).toHaveBeenLastCalledWith('/search?type=SHOE', { scroll: false });

    fireEvent.click(within(screen.getByTestId('filter-group-category')).getByLabelText('Running'));
    expect(mockPush).toHaveBeenLastCalledWith('/search?category=Running', { scroll: false });

    fireEvent.click(screen.getByLabelText('Entrenamiento'));
    expect(mockPush).toHaveBeenLastCalledWith('/search?usage=training', { scroll: false });
  });

  it('muestra y oculta los grupos con el botón de filtros', () => {
    render(<FiltersPanel query={emptyQuery} filters={filters} />);
    const toggle = screen.getByTestId('filters-toggle');
    const groups = screen.getByTestId('filters-groups');

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(groups).not.toHaveClass('filters__groups--open');

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveTextContent('Ocultar filtros');
    expect(groups).toHaveClass('filters__groups--open');
  });

  it('muestra los rangos de precio y talle con la cantidad de productos', () => {
    render(<FiltersPanel query={emptyQuery} filters={filters} />);

    expect(screen.getByRole('group', { name: 'Precio' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Talle' })).toBeInTheDocument();
    expect(screen.getAllByText('40 productos encontrados')).toHaveLength(2);
  });

  it('no muestra un rango sin datos', () => {
    const noPrice = { ...filters, price: { min: null, max: null } };
    render(<FiltersPanel query={emptyQuery} filters={noPrice} />);

    expect(screen.queryByRole('group', { name: 'Precio' })).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Talle' })).toBeInTheDocument();
  });

  it('agrega el precio a la URL al soltar el slider', () => {
    render(<FiltersPanel query={emptyQuery} filters={filters} />);
    const low = screen.getByLabelText('Precio mínimo');

    fireEvent.change(low, { target: { value: '60' } });
    fireEvent.pointerUp(low);

    expect(mockPush).toHaveBeenCalledWith('/search?minPrice=60', { scroll: false });
  });

  it('agrega el talle a la URL y conserva los demás filtros', () => {
    render(<FiltersPanel query={{ ...emptyQuery, brand: ['Nike'] }} filters={filters} />);
    const high = screen.getByLabelText('Talle máximo');

    fireEvent.change(high, { target: { value: '42' } });
    fireEvent.pointerUp(high);

    expect(mockPush).toHaveBeenCalledWith('/search?brand=Nike&maxSize=42', { scroll: false });
  });
});

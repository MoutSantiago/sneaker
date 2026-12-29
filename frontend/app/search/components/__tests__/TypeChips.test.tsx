import { render, screen, cleanup } from '@testing-library/react';
import TypeChips from '../TypeChips';
import type { CatalogQuery, FilterOption } from '@/types';

const emptyQuery: CatalogQuery = {
  brand: [],
  type: [],
  color: [],
  usage: [],
  category: [],
  sortBy: 'model',
  order: 'asc',
};

const types: FilterOption[] = [
  { value: 'SHOE', count: 22 },
  { value: 'SHOELACE', count: 2 },
  { value: 'INSOLE', count: 1 },
  { value: 'SOCK', count: 2 },
];

describe('TypeChips', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra los tres chips con sus contadores', () => {
    render(<TypeChips query={emptyQuery} types={types} />);

    expect(screen.getByTestId('type-chip-all')).toHaveTextContent('TODO [27]');
    expect(screen.getByTestId('type-chip-shoes')).toHaveTextContent('ZAPATILLAS [22]');
    expect(screen.getByTestId('type-chip-accessories')).toHaveTextContent('ACCESORIOS [5]');
  });

  it('enlaza cada chip a la búsqueda de su tipo', () => {
    render(<TypeChips query={emptyQuery} types={types} />);

    expect(screen.getByTestId('type-chip-all')).toHaveAttribute('href', '/search');
    expect(screen.getByTestId('type-chip-shoes')).toHaveAttribute('href', '/search?type=SHOE');
    expect(screen.getByTestId('type-chip-accessories')).toHaveAttribute(
      'href',
      '/search?type=SHOELACE,INSOLE,SOCK',
    );
  });

  it('conserva los demás filtros al cambiar de chip', () => {
    render(<TypeChips query={{ ...emptyQuery, brand: ['Nike'], type: ['SOCK'] }} types={types} />);

    expect(screen.getByTestId('type-chip-shoes')).toHaveAttribute(
      'href',
      '/search?brand=Nike&type=SHOE',
    );
    expect(screen.getByTestId('type-chip-all')).toHaveAttribute('href', '/search?brand=Nike');
  });

  it('marca como activo solo el chip de la selección actual', () => {
    render(<TypeChips query={{ ...emptyQuery, type: ['SHOE'] }} types={types} />);

    const shoes = screen.getByTestId('type-chip-shoes');
    expect(shoes).toHaveAttribute('aria-current', 'true');
    expect(shoes).toHaveClass('chip--active');
    expect(screen.getByTestId('type-chip-all')).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('type-chip-accessories')).not.toHaveAttribute('aria-current');
  });

  it('marca TODO como activo cuando no hay un tipo elegido', () => {
    render(<TypeChips query={emptyQuery} types={types} />);

    expect(screen.getByTestId('type-chip-all')).toHaveAttribute('aria-current', 'true');
  });

  it('reconoce ACCESORIOS aunque los tipos vengan en otro orden', () => {
    render(
      <TypeChips query={{ ...emptyQuery, type: ['SOCK', 'SHOELACE', 'INSOLE'] }} types={types} />,
    );

    expect(screen.getByTestId('type-chip-accessories')).toHaveAttribute('aria-current', 'true');
  });

  it('muestra los contadores en 0 si no hay opciones', () => {
    render(<TypeChips query={emptyQuery} types={[]} />);

    expect(screen.getByTestId('type-chip-all')).toHaveTextContent('TODO [0]');
    expect(screen.getByTestId('type-chip-shoes')).toHaveTextContent('ZAPATILLAS [0]');
    expect(screen.getByTestId('type-chip-accessories')).toHaveTextContent('ACCESORIOS [0]');
  });
});

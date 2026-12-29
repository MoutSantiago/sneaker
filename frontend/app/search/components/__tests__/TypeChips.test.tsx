import { render, screen, cleanup, fireEvent } from '@testing-library/react';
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
    const onChange = jest.fn();
    render(<TypeChips query={emptyQuery} types={types} onChange={onChange} />);

    expect(screen.getByTestId('type-chip-all')).toHaveTextContent('TODO [27]');
    expect(screen.getByTestId('type-chip-shoes')).toHaveTextContent('ZAPATILLAS [22]');
    expect(screen.getByTestId('type-chip-accessories')).toHaveTextContent('ACCESORIOS [5]');
  });

  it('avisó al padre con los tipos de cada chip', () => {
    const onChange = jest.fn();
    render(<TypeChips query={emptyQuery} types={types} onChange={onChange} />);

    fireEvent.click(screen.getByTestId('type-chip-all'));
    expect(onChange).toHaveBeenCalledWith([]);

    fireEvent.click(screen.getByTestId('type-chip-shoes'));
    expect(onChange).toHaveBeenCalledWith(['SHOE']);

    fireEvent.click(screen.getByTestId('type-chip-accessories'));
    expect(onChange).toHaveBeenCalledWith(['SHOELACE', 'INSOLE', 'SOCK']);
  });

  it('marca como activo solo el chip de la selección actual', () => {
    const onChange = jest.fn();
    render(
      <TypeChips query={{ ...emptyQuery, type: ['SHOE'] }} types={types} onChange={onChange} />,
    );

    const shoes = screen.getByTestId('type-chip-shoes');
    expect(shoes).toHaveAttribute('aria-current', 'true');
    expect(shoes).toHaveClass('chip--active');
    expect(screen.getByTestId('type-chip-all')).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('type-chip-accessories')).not.toHaveAttribute('aria-current');
  });

  it('marca TODO como activo cuando no hay un tipo elegido', () => {
    const onChange = jest.fn();
    render(<TypeChips query={emptyQuery} types={types} onChange={onChange} />);

    expect(screen.getByTestId('type-chip-all')).toHaveAttribute('aria-current', 'true');
  });

  it('reconoce ACCESORIOS aunque los tipos vengan en otro orden', () => {
    const onChange = jest.fn();
    render(
      <TypeChips
        query={{ ...emptyQuery, type: ['SOCK', 'SHOELACE', 'INSOLE'] }}
        types={types}
        onChange={onChange}
      />,
    );

    expect(screen.getByTestId('type-chip-accessories')).toHaveAttribute('aria-current', 'true');
  });

  it('muestra los contadores en 0 si no hay opciones', () => {
    const onChange = jest.fn();
    render(<TypeChips query={emptyQuery} types={[]} onChange={onChange} />);

    expect(screen.getByTestId('type-chip-all')).toHaveTextContent('TODO [0]');
    expect(screen.getByTestId('type-chip-shoes')).toHaveTextContent('ZAPATILLAS [0]');
    expect(screen.getByTestId('type-chip-accessories')).toHaveTextContent('ACCESORIOS [0]');
  });
});

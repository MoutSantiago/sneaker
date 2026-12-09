import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import RangeFilter from '../RangeFilter';

const onCommit = jest.fn();

const baseProps = {
  name: 'price' as const,
  label: 'Precio',
  bounds: { min: 40, max: 160, step: 1 },
  prefix: '$ ',
  total: 38,
  onCommit,
};

describe('RangeFilter', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra el título, los límites y la cantidad de productos', () => {
    render(<RangeFilter {...baseProps} />);

    expect(screen.getByRole('group', { name: 'Precio' })).toBeInTheDocument();
    expect(screen.getByTestId('range-price-low')).toHaveTextContent('$ 40');
    expect(screen.getByTestId('range-price-high')).toHaveTextContent('$ 160');
    expect(screen.getByText('38 productos encontrados')).toBeInTheDocument();
  });

  it('usa el singular cuando hay un solo producto', () => {
    render(<RangeFilter {...baseProps} total={1} />);

    expect(screen.getByText('1 producto encontrado')).toBeInTheDocument();
  });

  it('muestra los valores elegidos en la URL', () => {
    render(<RangeFilter {...baseProps} selectedMin={50} selectedMax={120} />);

    expect(screen.getByTestId('range-price-low')).toHaveTextContent('$ 50');
    expect(screen.getByTestId('range-price-high')).toHaveTextContent('$ 120');
  });

  it('limita los valores que están fuera de los límites del slider', () => {
    render(<RangeFilter {...baseProps} selectedMin={10} selectedMax={500} />);

    expect(screen.getByTestId('range-price-low')).toHaveTextContent('$ 40');
    expect(screen.getByTestId('range-price-high')).toHaveTextContent('$ 160');
  });

  it('actualiza los valores al arrastrar sin avisar todavía', () => {
    render(<RangeFilter {...baseProps} />);

    fireEvent.change(screen.getByLabelText('Precio mínimo'), { target: { value: '70' } });

    expect(screen.getByTestId('range-price-low')).toHaveTextContent('$ 70');
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('avisa el nuevo mínimo al soltar', () => {
    render(<RangeFilter {...baseProps} />);
    const low = screen.getByLabelText('Precio mínimo');

    fireEvent.change(low, { target: { value: '70' } });
    fireEvent.pointerUp(low);

    expect(onCommit).toHaveBeenCalledWith(70, undefined);
  });

  it('avisa el nuevo máximo al soltar una tecla', () => {
    render(<RangeFilter {...baseProps} />);
    const high = screen.getByLabelText('Precio máximo');

    fireEvent.change(high, { target: { value: '100' } });
    fireEvent.keyUp(high, { key: 'ArrowLeft' });

    expect(onCommit).toHaveBeenCalledWith(undefined, 100);
  });

  it('avisa también si la punta pierde el foco antes de soltarse', () => {
    render(<RangeFilter {...baseProps} />);
    const low = screen.getByLabelText('Precio mínimo');

    fireEvent.change(low, { target: { value: '60' } });
    fireEvent.blur(low);

    expect(onCommit).toHaveBeenCalledWith(60, undefined);
  });

  it('manda "sin límite" cuando una punta vuelve al extremo', () => {
    render(<RangeFilter {...baseProps} selectedMin={50} selectedMax={120} />);
    const low = screen.getByLabelText('Precio mínimo');

    fireEvent.change(low, { target: { value: '40' } });
    fireEvent.pointerUp(low);

    expect(onCommit).toHaveBeenCalledWith(undefined, 120);
  });

  it('no avisa si no hubo cambios', () => {
    render(<RangeFilter {...baseProps} selectedMin={50} />);

    fireEvent.pointerUp(screen.getByLabelText('Precio mínimo'));

    expect(onCommit).not.toHaveBeenCalled();
  });

  it('no deja que el mínimo pase al máximo', () => {
    render(<RangeFilter {...baseProps} selectedMax={100} />);

    fireEvent.change(screen.getByLabelText('Precio mínimo'), { target: { value: '150' } });

    expect(screen.getByTestId('range-price-low')).toHaveTextContent('$ 100');
  });

  it('se acomoda cuando cambian los valores elegidos desde afuera', () => {
    const { rerender } = render(<RangeFilter {...baseProps} selectedMin={50} />);

    rerender(<RangeFilter {...baseProps} selectedMin={80} />);

    expect(screen.getByTestId('range-price-low')).toHaveTextContent('$ 80');
  });
});

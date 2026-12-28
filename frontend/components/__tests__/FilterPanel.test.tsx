import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { FilterPanel } from '../FilterPanel';
import type { HeaderFilters } from '@/types';

const filters: HeaderFilters = {
  categories: [{ id: 1, name: 'Running' }],
  productTypes: ['SHOE'],
  brands: [{ id: 10, name: 'Nike' }],
  sizes: [39, 40],
  colors: ['black', 'white'],
  usages: [{ id: 2, name: 'running' }],
};

const renderPanel = (props: Partial<Parameters<typeof FilterPanel>[0]> = {}) => {
  const onSelect = jest.fn();
  const onClose = jest.fn();
  render(
    <FilterPanel
      isOpen={true}
      isClosing={false}
      filterType={null}
      filters={filters}
      loading={false}
      onSelect={onSelect}
      onClose={onClose}
      {...props}
    />,
  );
  return { onSelect, onClose };
};

describe('FilterPanel', () => {
  afterEach(() => cleanup());

  it('no renderiza nada cuando está cerrado', () => {
    render(
      <FilterPanel
        isOpen={false}
        isClosing={false}
        filterType={null}
        filters={filters}
        loading={false}
        onSelect={jest.fn()}
        onClose={jest.fn()}
      />,
    );
    expect(screen.queryByTestId('filter-modal')).not.toBeInTheDocument();
  });

  it('renderiza el panel de marcas con logos y nombres', () => {
    renderPanel({ filterType: 'marcas' });
    expect(screen.getByTestId('filter-modal')).toBeInTheDocument();
    expect(screen.getByText('Nike')).toBeInTheDocument();
    expect(screen.getByTestId('next-image')).toBeInTheDocument();
  });

  it('renderiza variantes (talle y color)', () => {
    renderPanel({ filterType: 'variantes' });
    expect(screen.getByText('Talle')).toBeInTheDocument();
    expect(screen.getByText('39')).toBeInTheDocument();
    expect(screen.getByText('Color')).toBeInTheDocument();
    expect(screen.getByLabelText('Negro')).toBeInTheDocument();
  });

  it('renderiza categorías, usos y tipos traducidos', () => {
    renderPanel({ filterType: 'categorias' });
    expect(screen.getByText('Categorías')).toBeInTheDocument();
    expect(screen.getByText('Running')).toBeInTheDocument();
    expect(screen.getByText('Usos')).toBeInTheDocument();
    expect(screen.getByText('running')).toBeInTheDocument();
    expect(screen.getByText('Tipos')).toBeInTheDocument();
    expect(screen.getByText('Calzado')).toBeInTheDocument();
  });

  it('aplica la clase de cierre cuando isClosing es true', () => {
    render(
      <FilterPanel
        isOpen={true}
        isClosing={true}
        filterType='marcas'
        filters={filters}
        loading={false}
        onSelect={jest.fn()}
        onClose={jest.fn()}
      />,
    );
    expect(screen.getByTestId('filter-modal')).toHaveClass(
      'filter--modal--closing',
    );
  });

  it('llama a onSelect al hacer click en una marca', () => {
    const { onSelect } = renderPanel({ filterType: 'marcas' });
    fireEvent.click(screen.getByText('Nike'));
    expect(onSelect).toHaveBeenCalledWith('brand', 'Nike');
  });

  it('llama a onSelect al hacer click en un talle', () => {
    const { onSelect } = renderPanel({ filterType: 'variantes' });
    fireEvent.click(screen.getByText('39'));
    expect(onSelect).toHaveBeenCalledWith('size', '39');
  });

  it('llama a onSelect al hacer click en una categoría', () => {
    const { onSelect } = renderPanel({ filterType: 'categorias' });
    fireEvent.click(screen.getByText('Running'));
    expect(onSelect).toHaveBeenCalledWith('category', 'Running');
  });

  it('expone aria-busy según loading', () => {
    render(
      <FilterPanel
        isOpen={true}
        isClosing={false}
        filterType='marcas'
        filters={filters}
        loading={true}
        onSelect={jest.fn()}
        onClose={jest.fn()}
      />,
    );
    expect(screen.getByTestId('filter-modal')).toHaveAttribute('aria-busy', 'true');
  });
});

import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import CatalogLayout from '../CatalogLayout';
import type { CatalogQuery } from '@/types';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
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

/**
 * Renderiza la estructura con un panel y un resultado de prueba.
 *
 * @param query - Selección del catálogo.
 */
const renderLayout = (query: CatalogQuery = emptyQuery) =>
  render(
    <CatalogLayout
      query={query}
      onSearch={jest.fn()}
      panel={<p>Panel de prueba</p>}
    >
      <p>Resultados de prueba</p>
    </CatalogLayout>,
  );

describe('CatalogLayout', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra el botón de filtros, el buscador, el panel y los resultados', () => {
    renderLayout();

    expect(screen.getByTestId('filters-toggle')).toBeInTheDocument();
    expect(screen.getByTestId('header-search-input')).toBeInTheDocument();
    expect(screen.getByText('Panel de prueba')).toBeInTheDocument();
    expect(screen.getByText('Resultados de prueba')).toBeInTheDocument();
  });

  it('arranca con los filtros cerrados', () => {
    renderLayout();

    const toggle = screen.getByTestId('filters-toggle');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-label', 'Mostrar filtros');
    expect(screen.getByTestId('catalog-body')).not.toHaveClass('body--open');
  });

  it('abre y cierra los filtros con el botón', () => {
    renderLayout();
    const toggle = screen.getByTestId('filters-toggle');

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-label', 'Ocultar filtros');
    expect(screen.getByTestId('catalog-body')).toHaveClass('body--open');

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('catalog-body')).not.toHaveClass('body--open');
  });

  it('muestra en el buscador el texto de la URL', () => {
    renderLayout({ ...emptyQuery, q: 'nike' });

    expect(screen.getByTestId('header-search-input')).toHaveValue('nike');
  });

  it('actualiza el buscador y mantiene los filtros abiertos cuando cambia la búsqueda', () => {
    const { rerender } = renderLayout({ ...emptyQuery, q: 'nike' });
    fireEvent.click(screen.getByTestId('filters-toggle'));

    rerender(
      <CatalogLayout
        query={{ ...emptyQuery, q: 'puma' }}
        onSearch={jest.fn()}
        panel={<p>Panel de prueba</p>}
      >
        <p>Resultados de prueba</p>
      </CatalogLayout>,
    );

    expect(screen.getByTestId('header-search-input')).toHaveValue('puma');
    expect(screen.getByTestId('catalog-body')).toHaveClass('body--open');
  });
});

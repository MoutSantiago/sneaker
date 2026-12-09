import { render, screen, cleanup } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import Header from '../Header';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
  usePathname: jest.fn(),
}));

const mockPathname = usePathname as jest.MockedFunction<typeof usePathname>;

describe('Header: lupa del buscador', () => {
  afterEach(() => {
    cleanup();
  });

  it('muestra la lupa en el inicio', () => {
    mockPathname.mockReturnValue('/');

    render(<Header />);

    expect(screen.getByTestId('icon-search')).toBeInTheDocument();
  });

  it('oculta la lupa en el catálogo, que ya tiene su barra de búsqueda', () => {
    mockPathname.mockReturnValue('/search');

    render(<Header />);

    expect(screen.queryByTestId('icon-search')).not.toBeInTheDocument();
    expect(screen.getByTestId('icon-favorites')).toBeInTheDocument();
  });

  it('muestra la lupa en el detalle de un producto', () => {
    mockPathname.mockReturnValue('/search/12');

    render(<Header />);

    expect(screen.getByTestId('icon-search')).toBeInTheDocument();
  });
});

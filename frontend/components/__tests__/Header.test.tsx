import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import { getHeaderFilters } from '@/lib/api/products';
import Header from '../Header';

jest.mock('next/navigation', () => {
  const pushes: jest.Mock[] = [];
  const useRouter = jest.fn(() => {
    const push = jest.fn();
    pushes.push(push);
    return { push };
  });
  (useRouter as jest.Mock & { pushes: jest.Mock[] }).pushes = pushes;
  return {
    useRouter,
    usePathname: jest.fn().mockReturnValue('/'),
  };
});
jest.mock('@/lib/api/products', () => ({
  getHeaderFilters: jest.fn(),
}));

const mockUseRouter = useRouter as jest.Mock & { pushes: jest.Mock[] };
const mockGetHeaderFilters = getHeaderFilters as jest.Mock;

function pushedUrls() {
  const urls: string[] = [];
  for (const push of mockUseRouter.pushes) {
    for (const call of push.mock.calls) {
      urls.push(String(call[0]));
    }
  }
  return urls;
}

describe('Header', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renderiza el header correctamente', () => {
    render(<Header />);
    const header = screen.getByTestId('header');
    expect(header).toBeInTheDocument();
    expect(header.tagName).toBe('HEADER');
  });

  it('muestra el logo', () => {
    render(<Header />);
    const logo = screen.getByTestId('header-logo');
    expect(logo).toBeInTheDocument();
    expect(logo).toHaveAttribute('alt', 'Logo de sneaker');
  });

  it('muestra la lista de categorías', () => {
    render(<Header />);
    const categoriesList = screen.getByTestId('header-categories');
    expect(categoriesList).toBeInTheDocument();
    expect(screen.getByText('Categorias')).toBeInTheDocument();
    expect(screen.getByText('Marcas')).toBeInTheDocument();
    expect(screen.getByText('Variantes')).toBeInTheDocument();
  });

  it('muestra los iconos de navegación', () => {
    render(<Header />);
    const iconsList = screen.getByTestId('header-icons');
    expect(iconsList).toBeInTheDocument();

    expect(screen.getByTestId('icon-search')).toBeInTheDocument();
    expect(screen.getByTestId('icon-assistant')).toBeInTheDocument();
    expect(screen.getByTestId('icon-favorites')).toBeInTheDocument();
    expect(screen.getByTestId('icon-cart')).toBeInTheDocument();
    expect(screen.getByTestId('icon-profile')).toBeInTheDocument();
  });

  it('tiene la estructura correcta de dos listas', () => {
    render(<Header />);
    const lists = screen.getAllByRole('list');
    expect(lists).toHaveLength(2);
  });

  it('abre el panel de filtros al hacer click en Categorías', () => {
    render(<Header />);
    fireEvent.click(screen.getByText('Categorias'));
    expect(screen.getByTestId('filter-modal')).toBeInTheDocument();
  });

  it('abre el overlay de búsqueda al hacer click en el icono de búsqueda', () => {
    render(<Header />);
    fireEvent.click(screen.getByTestId('icon-search'));
    expect(screen.getByTestId('search-overlay')).toBeInTheDocument();
    expect(screen.getByText('Busca tu producto')).toBeInTheDocument();
  });

  it('filtra por talle al seleccionar uno en Variantes', async () => {
    mockGetHeaderFilters.mockResolvedValue({
      categories: [],
      productTypes: [],
      brands: [],
      sizes: [39, 40],
      colors: [],
      usages: [],
    });
    render(<Header />);
    fireEvent.click(screen.getByText('Variantes'));
    await waitFor(() => expect(screen.getByText('40')).toBeInTheDocument());
    fireEvent.click(screen.getByText('40'));
    expect(pushedUrls()).toContain('/search?minSize=40&maxSize=40');
  });
});

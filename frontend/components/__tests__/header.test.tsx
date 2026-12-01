import { render, screen } from '@testing-library/react';
import Header from '../header';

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
});
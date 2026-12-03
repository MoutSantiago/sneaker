import { render, screen, cleanup } from '@testing-library/react';
import VerticalProductCard from '../VerticalPorductCard';

describe('VerticalProductCard', () => {
  const defaultProps = {
    id: 1,
    model: 'Air Max 270',
    description: 'Zapatillas deportivas cómodas para correr',
    price: 129.99,
    image: { width: 600, height: 600, url: '/air-max.jpg' },
    colors: ['black', 'white', 'red'],
    color: 'black',
  };

  afterEach(() => {
    cleanup();
  });

  it('renderiza la tarjeta de producto vertical correctamente', () => {
    render(<VerticalProductCard {...defaultProps} />);
    const card = screen.getByTestId('product-card-colors');
    expect(card).toBeInTheDocument();
  });

  it('muestra el título del modelo', () => {
    render(<VerticalProductCard {...defaultProps} />);
    expect(screen.getByTestId('product-card-title')).toHaveTextContent('Air Max 270');
    expect(screen.getByTestId('product-card-title').tagName).toBe('H3');
  });

  it('muestra la descripción', () => {
    render(<VerticalProductCard {...defaultProps} />);
    expect(screen.getByTestId('product-card-description')).toHaveTextContent(
      'Zapatillas deportivas cómodas para correr',
    );
  });

  it('muestra el precio original', () => {
    render(<VerticalProductCard {...defaultProps} />);
    expect(screen.getByTestId('product-card-original-price')).toHaveTextContent('$129.99');
  });

  it('muestra los colores disponibles', () => {
    render(<VerticalProductCard {...defaultProps} />);
    const colors = screen.getByTestId('product-card-colors');
    expect(colors).toBeInTheDocument();

    expect(screen.getByTestId('product-card-color-0')).toBeInTheDocument();
    expect(screen.getByTestId('product-card-color-1')).toBeInTheDocument();
    expect(screen.getByTestId('product-card-color-2')).toBeInTheDocument();

    expect(screen.getByTestId('product-card-color-link-0')).toHaveAttribute('href', '/product?id=1&color=black');
    expect(screen.getByTestId('product-card-color-link-0')).toHaveAttribute('aria-label', 'Color black');
  });

  it('muestra el enlace de favoritos', () => {
    render(<VerticalProductCard {...defaultProps} />);
    expect(screen.getByTestId('product-card-favorites')).toBeInTheDocument();
    expect(screen.getByTestId('product-card-favorites')).toHaveAttribute('href', '/favorites');
  });

  it('muestra el enlace "Ver producto"', () => {
    render(<VerticalProductCard {...defaultProps} />);
    const viewLink = screen.getByRole('link', { name: 'Ver producto' });
    expect(viewLink).toBeInTheDocument();
    expect(viewLink).toHaveAttribute('href', '/product?id=1&color=black');
  });

  it('muestra el enlace al carrito', () => {
    render(<VerticalProductCard {...defaultProps} />);
    const cartLink = screen.getAllByRole('link').find((link) => link.getAttribute('href') === '/cart');
    expect(cartLink).toBeInTheDocument();
  });

  describe('cuando hay descuento (sale)', () => {
    it('muestra el precio con descuento', () => {
      render(<VerticalProductCard {...defaultProps} sale={20} />);
      expect(screen.getByTestId('product-card-sale-price')).toBeInTheDocument();
      expect(screen.getByTestId('product-card-discounted-price')).toHaveTextContent('$103.99');
      expect(screen.getByTestId('product-card-sale-badge')).toHaveTextContent('(20% off)');
    });

    it('aplica la clase de descuento al precio original', () => {
      render(<VerticalProductCard {...defaultProps} sale={15} />);
      const originalPrice = screen.getByTestId('product-card-original-price');
      expect(originalPrice).toHaveClass('info__price--discount');
    });
  });

  describe('cuando NO hay descuento', () => {
    it('no muestra el precio con descuento', () => {
      render(<VerticalProductCard {...defaultProps} />);
      expect(screen.queryByTestId('product-card-sale-price')).not.toBeInTheDocument();
      expect(screen.queryByTestId('product-card-discounted-price')).not.toBeInTheDocument();
      expect(screen.queryByTestId('product-card-sale-badge')).not.toBeInTheDocument();
    });
  });

  describe('cuando hay stock', () => {
    it('muestra el stock', () => {
      render(<VerticalProductCard {...defaultProps} stock={10} />);
      expect(screen.getByTestId('product-card-stock')).toBeInTheDocument();
      expect(screen.getByTestId('product-card-stock')).toHaveTextContent('Stock (10)');
    });
  });

  describe('cuando NO hay stock', () => {
    it('no muestra el stock', () => {
      render(<VerticalProductCard {...defaultProps} />);
      expect(screen.queryByTestId('product-card-stock')).not.toBeInTheDocument();
    });
  });

  it('funciona con diferentes ids', () => {
    render(<VerticalProductCard {...defaultProps} id={42} />);
    expect(screen.getByTestId('product-card-color-link-0')).toHaveAttribute('href', '/product?id=42&color=black');
    const viewLink = screen.getByRole('link', { name: 'Ver producto' });
    expect(viewLink).toHaveAttribute('href', '/product?id=42&color=black');
  });
});

import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import ProductCard from '../ProductCard';

jest.mock('@/lib/api/cart', () => ({
  addToCart: jest.fn().mockResolvedValue(undefined),
}));

describe('ProductCard', () => {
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

  it('renderiza la tarjeta de producto correctamente', () => {
    render(<ProductCard {...defaultProps} />);
    const card = screen.getByTestId('product-card');
    expect(card).toBeInTheDocument();
    expect(card.tagName).toBe('ARTICLE');
  });

  it('muestra el título del modelo', () => {
    render(<ProductCard {...defaultProps} />);
    expect(screen.getByTestId('product-card-title')).toHaveTextContent('Air Max 270');
  });

  it('muestra la descripción', () => {
    render(<ProductCard {...defaultProps} />);
    expect(screen.getByTestId('product-card-description')).toHaveTextContent('Zapatillas deportivas cómodas para correr');
  });

  it('muestra el precio original', () => {
    render(<ProductCard {...defaultProps} />);
    expect(screen.getByTestId('product-card-original-price')).toHaveTextContent('$129.99');
  });

  it('muestra los colores disponibles', () => {
    render(<ProductCard {...defaultProps} />);
    const colors = screen.getByTestId('product-card-colors');
    expect(colors).toBeInTheDocument();

    expect(screen.getByTestId('product-card-color-0')).toBeInTheDocument();
    expect(screen.getByTestId('product-card-color-1')).toBeInTheDocument();
    expect(screen.getByTestId('product-card-color-2')).toBeInTheDocument();

    expect(screen.getByTestId('product-card-color-link-0')).toHaveAttribute('href', '/search/1?color=black');
    expect(screen.getByTestId('product-card-color-link-0')).toHaveAttribute('aria-label', 'Color black');
  });

  it('muestra las acciones de favoritos y carrito', () => {
    render(<ProductCard {...defaultProps} />);
    expect(screen.getByTestId('product-card-favorites')).toBeInTheDocument();
    expect(screen.getByTestId('product-card-favorites')).toHaveAttribute('href', '/favorites');
    expect(screen.getByTestId('product-card-cart')).toBeInTheDocument();
    expect(screen.getByTestId('product-card-cart')).toHaveAttribute('href', '/cart');
  });

  describe('cuando la variante ya está en el carrito (inCart)', () => {
    it('renderiza un enlace al carrito en lugar del botón de agregar', () => {
      render(<ProductCard {...defaultProps} variantId={10} inCart />);
      const cart = screen.getByTestId('product-card-cart');
      expect(cart.tagName).toBe('A');
      expect(cart).toHaveAttribute('href', '/cart');
      expect(cart).toHaveAttribute('aria-label', 'Ir al carrito');
    });

    it('no renderiza el botón de agregar al carrito', () => {
      render(<ProductCard {...defaultProps} variantId={10} inCart />);
      expect(
        screen.queryByRole('button', { name: 'Agregar al carrito' }),
      ).not.toBeInTheDocument();
    });

    it('aplica colores invertidos al ítem del carrito', () => {
      render(<ProductCard {...defaultProps} variantId={10} inCart />);
      const cart = screen.getByTestId('product-card-cart');
      expect(cart).toHaveClass('actions__item--in-cart');
    });
  });

  describe('cuando la variante tiene variantId pero no está en el carrito', () => {
    it('renderiza el botón de agregar al carrito', () => {
      render(<ProductCard {...defaultProps} variantId={10} />);
      const cart = screen.getByTestId('product-card-cart');
      expect(cart.tagName).toBe('BUTTON');
      expect(cart).toHaveAttribute('aria-label', 'Agregar al carrito');
      expect(cart).not.toHaveClass('actions__item--in-cart');
    });
  });

  it('muestra el enlace "Ver Producto"', () => {
    render(<ProductCard {...defaultProps} />);
    const viewLink = screen.getByRole('link', { name: 'Ver producto' });
    expect(viewLink).toBeInTheDocument();
    expect(viewLink).toHaveAttribute('href', '/search/1?color=black');
  });

  describe('cuando hay descuento (sale)', () => {
    it('muestra el precio con descuento', () => {
      render(<ProductCard {...defaultProps} sale={20} />);
      expect(screen.getByTestId('product-card-sale-price')).toBeInTheDocument();
      expect(screen.getByTestId('product-card-discounted-price')).toHaveTextContent('$103.99');
      expect(screen.getByTestId('product-card-sale-badge')).toHaveTextContent('(20% off)');
    });

    it('aplica la clase de descuento al precio original', () => {
      render(<ProductCard {...defaultProps} sale={15} />);
      const originalPrice = screen.getByTestId('product-card-original-price');
      expect(originalPrice).toHaveClass('info__price--discount');
    });
  });

  describe('cuando NO hay descuento', () => {
    it('no muestra el precio con descuento', () => {
      render(<ProductCard {...defaultProps} />);
      expect(screen.queryByTestId('product-card-sale-price')).not.toBeInTheDocument();
      expect(screen.queryByTestId('product-card-discounted-price')).not.toBeInTheDocument();
      expect(screen.queryByTestId('product-card-sale-badge')).not.toBeInTheDocument();
    });

    it('no aplica la clase de descuento al precio original', () => {
      render(<ProductCard {...defaultProps} />);
      const originalPrice = screen.getByTestId('product-card-original-price');
      expect(originalPrice).not.toHaveClass('info__price--discount');
    });
  });

  describe('cuando hay stock', () => {
    it('muestra el stock', () => {
      render(<ProductCard {...defaultProps} stock={10} />);
      expect(screen.getByTestId('product-card-stock')).toBeInTheDocument();
      expect(screen.getByTestId('product-card-stock')).toHaveTextContent('Stock (10)');
    });
  });

  describe('cuando NO hay stock', () => {
    it('no muestra el stock', () => {
      render(<ProductCard {...defaultProps} />);
      expect(screen.queryByTestId('product-card-stock')).not.toBeInTheDocument();
    });
  });

  it('calcula correctamente el precio con descuento para varios porcentajes', () => {
    const { rerender } = render(<ProductCard {...defaultProps} sale={50} />);
    expect(screen.getByTestId('product-card-discounted-price')).toHaveTextContent('$65.00');

    rerender(<ProductCard {...defaultProps} sale={10} />);
    expect(screen.getByTestId('product-card-discounted-price')).toHaveTextContent('$116.99');

    rerender(<ProductCard {...defaultProps} sale={100} />);
    expect(screen.getByTestId('product-card-discounted-price')).toHaveTextContent('$0.00');
  });

  describe('al agregar al carrito', () => {
    it('marca la variante como en carrito inmediatamente (optimista)', async () => {
      render(<ProductCard {...defaultProps} variantId={10} />);
      const cart = screen.getByTestId('product-card-cart');
      expect(cart.tagName).toBe('BUTTON');
      expect(cart).toHaveAttribute('aria-label', 'Agregar al carrito');

      fireEvent.click(cart);

      // Se refleja de inmediato sin esperar la respuesta del servidor
      await waitFor(() => {
        const updated = screen.getByTestId('product-card-cart');
        expect(updated.tagName).toBe('A');
        expect(updated).toHaveAttribute('href', '/cart');
        expect(updated).toHaveAttribute('aria-label', 'Ir al carrito');
      });
    });
  });
});
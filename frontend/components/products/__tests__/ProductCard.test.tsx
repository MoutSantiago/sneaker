import { render, screen, cleanup } from '@testing-library/react';
import ProductCard from '../ProductCard';

describe('ProductCard', () => {
  const defaultProps = {
    id: 1,
    model: 'Air Max 270',
    description: 'Zapatillas deportivas cómodas para correr',
    price: 129.99,
    image: { width: 600, height: 600, url: '/air-max.jpg' },
    colors: ['black', 'white', 'red'],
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
    expect(screen.getByTestId('product-card-description')).toHaveTextContent(
      'Zapatillas deportivas cómodas para correr',
    );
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

    expect(screen.getByTestId('product-card-color-link-0')).toHaveAttribute('href', '/product/1');
    expect(screen.getByTestId('product-card-color-link-0')).toHaveAttribute(
      'aria-label',
      'Color black',
    );
  });

  it('muestra las acciones de favoritos y carrito', () => {
    render(<ProductCard {...defaultProps} />);
    expect(screen.getByTestId('product-card-favorites')).toBeInTheDocument();
    expect(screen.getByTestId('product-card-favorites')).toHaveAttribute('href', '/favorites');
    expect(screen.getByTestId('product-card-cart')).toBeInTheDocument();
    expect(screen.getByTestId('product-card-cart')).toHaveAttribute('href', '/cart');
  });

  it('muestra el enlace "Ver Producto"', () => {
    render(<ProductCard {...defaultProps} />);
    const viewLink = screen.getByRole('link', { name: 'Ver producto' });
    expect(viewLink).toBeInTheDocument();
    expect(viewLink).toHaveAttribute('href', '/products/1');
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

  describe('variante estática (alwaysShowInfo)', () => {
    it('aplica la clase estática al contenedor', () => {
      render(<ProductCard {...defaultProps} alwaysShowInfo />);
      expect(screen.getByTestId('product-card')).toHaveClass('card__container--static');
    });

    it('muestra imagen, nombre y precio con dos decimales', () => {
      render(<ProductCard {...defaultProps} price={100} alwaysShowInfo />);
      expect(screen.getByTestId('product-card-image')).toBeInTheDocument();
      expect(screen.getByTestId('product-card-title')).toHaveTextContent('Air Max 270');
      expect(screen.getByTestId('product-card-original-price')).toHaveTextContent('$100.00');
    });

    it('mantiene las acciones de favoritos y carrito', () => {
      render(<ProductCard {...defaultProps} alwaysShowInfo />);
      expect(screen.getByTestId('product-card-favorites')).toBeInTheDocument();
      expect(screen.getByTestId('product-card-cart')).toBeInTheDocument();
    });

    it('no muestra descripción, colores ni el enlace "Ver producto"', () => {
      render(<ProductCard {...defaultProps} alwaysShowInfo />);
      expect(screen.queryByTestId('product-card-description')).not.toBeInTheDocument();
      expect(screen.queryByTestId('product-card-colors')).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Ver producto' })).not.toBeInTheDocument();
    });

    it('sin la prop conserva el comportamiento original', () => {
      render(<ProductCard {...defaultProps} />);
      expect(screen.getByTestId('product-card')).not.toHaveClass('card__container--static');
      expect(screen.getByTestId('product-card-description')).toBeInTheDocument();
    });
  });
});

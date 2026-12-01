import { render, screen, cleanup } from '@testing-library/react';
import SaleCard from '../sale_card';

describe('SaleCard', () => {
  const defaultProps = {
    id: 1,
    title: 'Rebajas de Verano',
    percentage: 30,
    description: 'Hasta 50% de descuento en zapatillas seleccionadas',
    image: '/summer-sale.jpg',
  };

  afterEach(() => {
    cleanup();
  });

  it('renderiza la tarjeta de oferta correctamente', () => {
    render(<SaleCard {...defaultProps} />);
    const card = screen.getByTestId('sale-card');
    expect(card).toBeInTheDocument();
    expect(card.tagName).toBe('ARTICLE');
  });

  it('muestra el título de la oferta', () => {
    render(<SaleCard {...defaultProps} />);
    expect(screen.getByTestId('sale-card-title')).toHaveTextContent('Rebajas de Verano');
    expect(screen.getByTestId('sale-card-title').tagName).toBe('H3');
  });

  it('muestra el porcentaje de descuento', () => {
    render(<SaleCard {...defaultProps} />);
    expect(screen.getByTestId('sale-card-percentage')).toHaveTextContent('(30% OFF)');
  });

  it('muestra la descripción', () => {
    render(<SaleCard {...defaultProps} />);
    expect(screen.getByTestId('sale-card-description')).toHaveTextContent('Hasta 50% de descuento en zapatillas seleccionadas');
  });

  it('la imagen tiene el alt correcto', () => {
    render(<SaleCard {...defaultProps} />);
    const image = screen.getByTestId('sale-card-image');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('alt', 'Hasta 50% de descuento en zapatillas seleccionadas');
  });

  it('el enlace tiene el href correcto basado en el id', () => {
    render(<SaleCard {...defaultProps} />);
    const link = screen.getByTestId('sale-card-link');
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/product/1');
  });

  it('funciona con diferentes ids', () => {
    render(<SaleCard {...defaultProps} id={99} />);
    expect(screen.getByTestId('sale-card-link')).toHaveAttribute('href', '/product/99');
  });

  it('funciona con diferentes porcentajes', () => {
    render(<SaleCard {...defaultProps} percentage={50} />);
    expect(screen.getByTestId('sale-card-percentage')).toHaveTextContent('(50% OFF)');
  });

  it('funciona con porcentaje 10', () => {
    render(<SaleCard {...defaultProps} percentage={10} />);
    expect(screen.getByTestId('sale-card-percentage')).toHaveTextContent('(10% OFF)');
  });

  it('funciona con diferentes títulos', () => {
    render(<SaleCard {...defaultProps} title='Black Friday' />);
    expect(screen.getByTestId('sale-card-title')).toHaveTextContent('Black Friday');
  });

  it('funciona con diferentes descripciones', () => {
    render(<SaleCard {...defaultProps} description='Oferta especial por tiempo limitado' />);
    expect(screen.getByTestId('sale-card-description')).toHaveTextContent('Oferta especial por tiempo limitado');
    const image = screen.getByTestId('sale-card-image');
    expect(image).toHaveAttribute('alt', 'Oferta especial por tiempo limitado');
  });
});
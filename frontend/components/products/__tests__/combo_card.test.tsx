import { render, screen, cleanup } from '@testing-library/react';
import ComboCard from '../combo_card';

describe('ComboCard', () => {
  const defaultProps = {
    id: 1,
    title: 'Combo Running',
    price: 199.99,
    description: 'Zapatillas + calcetines + botella de agua',
    images: ['/combo1.jpg', '/combo2.jpg', '/combo3.jpg'],
  };

  afterEach(() => {
    cleanup();
  });

  it('renderiza la tarjeta de combo correctamente', () => {
    render(<ComboCard {...defaultProps} />);
    const card = screen.getByTestId('combo-card');
    expect(card).toBeInTheDocument();
    expect(card.tagName).toBe('ARTICLE');
  });

  it('muestra el título del combo', () => {
    render(<ComboCard {...defaultProps} />);
    expect(screen.getByTestId('combo-card-title')).toHaveTextContent('Combo Running');
    expect(screen.getByTestId('combo-card-title').tagName).toBe('H3');
  });

  it('muestra el precio del combo', () => {
    render(<ComboCard {...defaultProps} />);
    expect(screen.getByTestId('combo-card-price')).toHaveTextContent('$199.99');
  });

  it('muestra la descripción', () => {
    render(<ComboCard {...defaultProps} />);
    expect(screen.getByTestId('combo-card-description')).toHaveTextContent('Zapatillas + calcetines + botella de agua');
  });

  it('muestra las tres imágenes', () => {
    render(<ComboCard {...defaultProps} />);
    const images = screen.getByTestId('combo-card-images');
    expect(images).toBeInTheDocument();

    expect(screen.getByTestId('combo-card-image-0')).toBeInTheDocument();
    expect(screen.getByTestId('combo-card-image-0')).toHaveAttribute('alt', 'Img 1');

    expect(screen.getByTestId('combo-card-image-1')).toBeInTheDocument();
    expect(screen.getByTestId('combo-card-image-1')).toHaveAttribute('alt', 'Img 2');

    expect(screen.getByTestId('combo-card-image-2')).toBeInTheDocument();
    expect(screen.getByTestId('combo-card-image-2')).toHaveAttribute('alt', 'Img 3');
  });

  it('el enlace tiene el href correcto basado en el id', () => {
    render(<ComboCard {...defaultProps} />);
    const link = screen.getByTestId('combo-card-link');
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/product/1');
  });

  it('funciona con diferentes ids', () => {
    render(<ComboCard {...defaultProps} id={42} />);
    expect(screen.getByTestId('combo-card-link')).toHaveAttribute('href', '/product/42');
  });

  it('funciona con diferentes precios', () => {
    render(<ComboCard {...defaultProps} price={299.5} />);
    expect(screen.getByTestId('combo-card-price')).toHaveTextContent('$299.5');
  });

  it('funciona con precio 0', () => {
    render(<ComboCard {...defaultProps} price={0} />);
    expect(screen.getByTestId('combo-card-price')).toHaveTextContent('$0');
  });

  it('funciona con diferentes títulos', () => {
    render(<ComboCard {...defaultProps} title='Combo Training' />);
    expect(screen.getByTestId('combo-card-title')).toHaveTextContent('Combo Training');
  });

  it('funciona con diferentes descripciones', () => {
    render(<ComboCard {...defaultProps} description='Pack completo para entrenar' />);
    expect(screen.getByTestId('combo-card-description')).toHaveTextContent('Pack completo para entrenar');
  });
});
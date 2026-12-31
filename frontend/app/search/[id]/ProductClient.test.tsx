'use client';

import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import ProductClient from './ProductClient';

const mockProduct = {
  id: 1,
  model: 'Air Max 90',
  description: 'Zapatilla clásica de running',
  price: 120.5,
  type: 'SHOE',
  material: 'Cuero',
  brand_id: 1,
  brand: { name: 'Nike' },
  variants: [
    {
      id: 1,
      product_id: 1,
      size: 42,
      color: 'black',
      stock: 5,
      priority: 1,
      price: 120.5,
      image: {
        id: 1,
        width: 800,
        height: 800,
        url: '/black-42.jpg',
        object_key: 'key1',
        mime_type: 'image/jpeg',
        size_bytes: 1000,
        created_at: '2026-01-01',
      },
      image_id: 1,
    },
    {
      id: 2,
      product_id: 1,
      size: 43,
      color: 'black',
      stock: 3,
      priority: 1,
      price: 120.5,
      image: {
        id: 2,
        width: 800,
        height: 800,
        url: '/black-43.jpg',
        object_key: 'key2',
        mime_type: 'image/jpeg',
        size_bytes: 1000,
        created_at: '2026-01-01',
      },
      image_id: 2,
    },
    {
      id: 3,
      product_id: 1,
      size: 42,
      color: 'white',
      stock: 0,
      priority: 1,
      price: 120.5,
      image: null,
      image_id: null,
    },
  ],
  colors: ['black', 'white'],
  sizes: [42, 43],
};

describe('ProductClient', () => {
  afterEach(() => {
    cleanup();
  });

  it('renderiza el producto con su modelo y precio', () => {
    render(<ProductClient product={mockProduct} />);
    expect(screen.getByText('Air Max 90')).toBeInTheDocument();
    expect(screen.getByText('$120.50')).toBeInTheDocument();
  });

  it('muestra la descripción del producto', () => {
    render(<ProductClient product={mockProduct} />);
    expect(screen.getByText('Zapatilla clásica de running')).toBeInTheDocument();
  });

  it('muestra los colores disponibles como spans con clase de color', () => {
    render(<ProductClient product={mockProduct} />);
    const blackColor = document.querySelector('.color.color--black');
    const whiteColor = document.querySelector('.color.color--white');
    expect(blackColor).toBeInTheDocument();
    expect(whiteColor).toBeInTheDocument();
  });

  it('muestra los talles disponibles como botones', () => {
    render(<ProductClient product={mockProduct} />);
    expect(screen.getByText('42')).toBeInTheDocument();
    expect(screen.getByText('43')).toBeInTheDocument();
  });

  it('inicializa con la primera variante cuando no hay query params', () => {
    render(<ProductClient product={mockProduct} />);
    expect(screen.getByText('Stock disponible: 5')).toBeInTheDocument();
  });

  it('inicializa con color y talle inicial cuando coinciden con una variante', () => {
    render(<ProductClient product={mockProduct} initialColor='white' initialSize={42} />);
    expect(screen.getByText('Stock disponible: 0')).toBeInTheDocument();
  });

  it('cambia de color seleccionando un color diferente', () => {
    render(<ProductClient product={mockProduct} initialColor='black' initialSize={42} />);
    const whiteColor = document.querySelector('.color.color--white');
    expect(whiteColor).toBeInTheDocument();
    fireEvent.click(whiteColor!.parentElement!);
    expect(screen.getByText('Stock disponible: 0')).toBeInTheDocument();
  });

  it('cambia de talle seleccionando un talle diferente', () => {
    render(<ProductClient product={mockProduct} initialColor='black' initialSize={42} />);
    fireEvent.click(screen.getByText('43'));
    expect(screen.getByText('Stock disponible: 3')).toBeInTheDocument();
  });

  it('mantiene el color al cambiar de talle si existe esa combinación', () => {
    render(<ProductClient product={mockProduct} initialColor='black' initialSize={42} />);
    fireEvent.click(screen.getByText('43'));
    expect(screen.getByText('$120.50')).toBeInTheDocument();
    expect(screen.getByText('Stock disponible: 3')).toBeInTheDocument();
  });

  it('muestra el precio de la variante seleccionada', () => {
    render(<ProductClient product={mockProduct} initialColor='black' initialSize={43} />);
    expect(screen.getByText('$120.50')).toBeInTheDocument();
  });

  it('muestra el precio del producto cuando no hay variante seleccionada', () => {
    const productNoVariants = { ...mockProduct, variants: [], colors: [], sizes: [] };
    render(<ProductClient product={productNoVariants} />);
    expect(screen.getByText('$120.50')).toBeInTheDocument();
  });

  it('no se rompe cuando el producto no tiene variantes', () => {
    const productNoVariants = { ...mockProduct, variants: [], colors: [], sizes: [] };
    render(<ProductClient product={productNoVariants} />);
    expect(screen.getByText('Air Max 90')).toBeInTheDocument();
  });

  it('inicializa con el color de la URL cuando no hay talle especificado', () => {
    render(<ProductClient product={mockProduct} initialColor='white' />);
    // La primera variante con color white es la id 3 (talle 42, stock 0)
    expect(screen.getByText('Stock disponible: 0')).toBeInTheDocument();
  });

  it('inicializa con el primer talle del color de la URL cuando no hay talle especificado', () => {
    render(<ProductClient product={mockProduct} initialColor='black' />);
    // La primera variante con color black es la id 1 (talle 42, stock 5)
    expect(screen.getByText('Stock disponible: 5')).toBeInTheDocument();
  });

  it('no se rompe cuando el color de la URL no existe en las variantes', () => {
    render(<ProductClient product={mockProduct} initialColor='rojo' />);
    // Debe caer al primer color disponible (black, stock 5)
    expect(screen.getByText('Stock disponible: 5')).toBeInTheDocument();
  });

  it('muestra la promoción con el precio final y el original tachado', () => {
    render(<ProductClient product={{ ...mockProduct, sale_price: 96.4, sale_percentage: 20 }} />);

    expect(screen.getByTestId('detail-promo')).toHaveTextContent('-20%');
    expect(screen.getByText('$96.40')).toBeInTheDocument();
    expect(screen.getByText('$120.50').tagName).toBe('DEL');
  });
});

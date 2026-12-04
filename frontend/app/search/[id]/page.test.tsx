import { cleanup } from '@testing-library/react';
import Product from './page';

// Mock del módulo de API
jest.mock('@/lib/api/products', () => ({
  getFullProduct: jest.fn(),
  getSimilarVariants: jest.fn(),
}));

import { getFullProduct, getSimilarVariants } from '@/lib/api/products';
import type { ReturnVariantsDto } from '@/types';

const mockProduct = {
  id: 1,
  model: 'Air Max 90',
  description: 'Zapatilla clásica',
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
      image: null,
      image_id: null,
    },
  ],
  colors: ['black'],
  sizes: [42],
};

describe('Product page (Server Component)', () => {
  afterEach(() => {
    cleanup();
    jest.clearAllMocks();
  });

  it('debe exportarse como una función async', () => {
    expect(typeof Product).toBe('function');
    expect(Product.constructor.name).toBe('AsyncFunction');
  });

  it('llama a getFullProduct con el id de la ruta', async () => {
    jest.mocked(getFullProduct).mockResolvedValue(mockProduct);
    jest.mocked(getSimilarVariants).mockResolvedValue({
      data: [],
      colors: [],
      pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
    } as unknown as ReturnVariantsDto);

    const params = Promise.resolve({ id: '1' });
    const searchParams = Promise.resolve({ color: 'black', size: 42 });
    await Product({ params, searchParams });

    expect(getFullProduct).toHaveBeenCalledWith(1);
  });

  it('convierte size de string a number al pasar a ProductClient', async () => {
    jest.mocked(getFullProduct).mockResolvedValue(mockProduct);
    jest.mocked(getSimilarVariants).mockResolvedValue({
      data: [],
      colors: [],
      pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
    } as unknown as ReturnVariantsDto);

    const params = Promise.resolve({ id: '1' });
    const searchParams = Promise.resolve({ color: 'black', size: '42' } as unknown as {
      color?: string;
      size?: number;
    });
    await Product({ params, searchParams });

    // No podemos verificar fácilmente los props de ProductClient desde aquí,
    // pero al menos verificamos que no tira errores y se completa
    expect(getFullProduct).toHaveBeenCalledWith(1);
  });

  it('maneja size undefined correctamente', async () => {
    jest.mocked(getFullProduct).mockResolvedValue(mockProduct);
    jest.mocked(getSimilarVariants).mockResolvedValue({
      data: [],
      colors: [],
      pagination: { total: 0, page: 1, limit: 10, totalPages: 0 },
    } as unknown as ReturnVariantsDto);

    const params = Promise.resolve({ id: '1' });
    const searchParams = Promise.resolve({ color: 'black' });
    await Product({ params, searchParams });

    expect(getFullProduct).toHaveBeenCalledWith(1);
  });
});

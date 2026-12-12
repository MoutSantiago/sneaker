import { calculateOrderTotals, formatPrice } from './cart';
import type { OrderSummaryItem } from '@/types';

const ITEMS: OrderSummaryItem[] = [
  { id: 1, name: 'Nike Air Max Impact 4', price: 89990 },
  { id: 2, name: 'Adidas Runfalcon 3.0', price: 74990 },
  { id: 3, name: 'Puma Caven 2.0', price: 69990 },
  { id: 4, name: 'Combo Urban Essential', price: 69990 },
];

describe('formatPrice', () => {
  it.each([
    [0, '$0'],
    [999, '$999'],
    [5000, '$5.000'],
    [89990, '$89.990'],
    [1234567, '$1.234.567'],
  ])('da formato a %i como %s', (amount, expected) => {
    expect(formatPrice(amount)).toBe(expected);
  });

  it('pone el signo antes del $ en los importes negativos', () => {
    expect(formatPrice(-10000)).toBe('-$10.000');
  });

  it('redondea los decimales al peso', () => {
    expect(formatPrice(1999.6)).toBe('$2.000');
  });

  it('no muestra signo si el importe redondea a cero', () => {
    expect(formatPrice(-0.4)).toBe('$0');
  });
});

describe('calculateOrderTotals', () => {
  it('suma los ítems para obtener el subtotal', () => {
    expect(calculateOrderTotals(ITEMS, 5000, 10000).subtotal).toBe(304960);
  });

  it('suma el envío y resta el descuento para obtener el total', () => {
    expect(calculateOrderTotals(ITEMS, 5000, 10000).total).toBe(299960);
  });

  it('con el carrito vacío el subtotal es 0 y el total es el envío', () => {
    expect(calculateOrderTotals([], 5000, 0)).toEqual({ subtotal: 0, total: 5000 });
  });

  it('no devuelve un total negativo si el descuento es mayor', () => {
    const items = [{ id: 1, name: 'Medias', price: 1000 }];

    expect(calculateOrderTotals(items, 0, 5000).total).toBe(0);
  });
});

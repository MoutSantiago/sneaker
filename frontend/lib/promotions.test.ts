import { getActivePromotion, getActiveSales, getCartDiscount } from './promotions';
import type { ProductPromotion } from '@/types/product';
import type { Sale } from '@/types/sale';

describe('lib/promotions', () => {
  it('should return the promotion when the data is valid', () => {
    expect(getActivePromotion('100', { sale_price: 80, sale_percentage: 20 })).toEqual({
      originalPrice: 100,
      salePrice: 80,
      percentage: 20,
    });
  });

  it.each([
    ['missing fields', {}],
    ['missing percentage', { sale_price: 80 }],
    ['missing sale price', { sale_percentage: 20 }],
    ['null fields', { sale_price: null, sale_percentage: null }],
    ['zero percentage', { sale_price: 100, sale_percentage: 0 }],
    ['percentage above 100', { sale_price: 80, sale_percentage: 120 }],
    ['sale price not lower', { sale_price: 100, sale_percentage: 20 }],
  ])('should return null with %s', (_case, promotion) => {
    expect(getActivePromotion(100, promotion as ProductPromotion)).toBeNull();
  });

  describe('getCartDiscount', () => {
    it('should add up the savings of the items with a promotion', () => {
      const items = [
        { quantity: 2, unit_price: 100, sale_price: 80, sale_percentage: 20 },
        { quantity: 1, unit_price: 50 },
      ];

      expect(getCartDiscount(items as Parameters<typeof getCartDiscount>[0])).toBe(40);
    });
  });
});
describe('getActiveSales', () => {
  const now = new Date('2027-01-15T12:00:00.000Z');
  const buildSale = (id: number, start: string, end: string) =>
    ({ id, start_date: start, end_date: end }) as Sale;

  it('should keep only the sales that are running', () => {
    const sales = [
      buildSale(1, '2027-01-01T00:00:00.000Z', '2027-01-31T00:00:00.000Z'),
      buildSale(2, '2026-11-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z'),
      buildSale(3, '2027-02-01T00:00:00.000Z', '2027-03-01T00:00:00.000Z'),
    ];

    expect(getActiveSales(sales, now).map((sale) => sale.id)).toEqual([1]);
  });

  it('should include sales that start or end right now', () => {
    const sales = [
      buildSale(1, now.toISOString(), '2027-01-31T00:00:00.000Z'),
      buildSale(2, '2027-01-01T00:00:00.000Z', now.toISOString()),
    ];

    expect(getActiveSales(sales, now)).toHaveLength(2);
  });
});

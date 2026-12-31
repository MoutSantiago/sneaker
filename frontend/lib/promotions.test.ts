import { getActivePromotion, getCartDiscount } from './promotions';
import type { ProductPromotion } from '@/types/product';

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

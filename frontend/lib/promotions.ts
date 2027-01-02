import type { ProductPromotion } from '@/types/product';
import type { CartItemResponse } from '@/types/cart';
import type { Sale } from '@/types/sale';

/** Datos de una promoción válida, listos para mostrar. */
export interface ActivePromotion {
  originalPrice: number;
  salePrice: number;
  percentage: number;
}

/**
 * Devuelve la promoción a mostrar, solo si los datos del backend son coherentes.
 *
 * @param price - Precio original (algunos endpoints lo envían como texto).
 * @param promotion - Campos de promoción del producto o variante.
 * @returns La promoción, o null si se debe mostrar el precio normal.
 */
export function getActivePromotion(
  price: number | string,
  { sale_price: salePrice, sale_percentage: percentage }: ProductPromotion,
): ActivePromotion | null {
  const originalPrice = Number(price);

  if (typeof salePrice !== 'number' || typeof percentage !== 'number') return null;
  if (percentage <= 0 || percentage > 100) return null;
  if (salePrice < 0 || !(salePrice < originalPrice)) return null;

  return { originalPrice, salePrice, percentage };
}

/**
 * Suma lo que se ahorra en el carrito gracias a las promociones vigentes.
 *
 * @param items - Ítems devueltos por GET /cart.
 * @returns El ahorro en pesos, como número positivo.
 */
export function getCartDiscount(items: CartItemResponse[]): number {
  return items.reduce((total, item) => {
    const promotion = getActivePromotion(item.unit_price, item);
    if (!promotion) return total;

    const original = Math.round(item.quantity * promotion.originalPrice);
    const discounted = Math.round(item.quantity * promotion.salePrice);
    return total + original - discounted;
  }, 0);
}

/**
 * Filtra las promociones que están vigentes en un momento dado.
 * Los extremos cuentan como vigentes, igual que en el backend.
 *
 * @param sales - Promociones devueltas por GET /sale.
 * @param now - Momento contra el que se compara (por defecto, el actual).
 * @returns Solo las promociones vigentes.
 */
export function getActiveSales(sales: Sale[], now: Date = new Date()): Sale[] {
  return sales.filter((sale) => new Date(sale.start_date) <= now && now <= new Date(sale.end_date));
}

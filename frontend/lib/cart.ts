import type { OrderSummaryItem, OrderTotals } from '@/types';

/**
 * Da formato de pesos a un importe: puntos de miles y sin decimales ($89.990).
 * Los decimales se redondean al peso. Los negativos llevan el signo antes del $.
 *
 * @param amount - Importe en pesos.
 * @returns Texto listo para mostrar, por ejemplo "$5.000" o "-$10.000".
 */
export function formatPrice(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  const digits = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const sign = amount < 0 && rounded > 0 ? '-' : '';

  return `${sign}$${digits}`;
}

/**
 * Calcula el subtotal y el total del resumen del pedido.
 * El subtotal es la suma de los ítems; el total suma el envío y resta el descuento.
 * Si el descuento supera lo que hay que pagar, el total queda en 0.
 *
 * @param items - Ítems del carrito.
 * @param shipping - Costo de envío en pesos.
 * @param discount - Descuento en pesos, como número positivo.
 * @returns Subtotal y total en pesos.
 */
export function calculateOrderTotals(
  items: OrderSummaryItem[],
  shipping: number,
  discount: number,
): OrderTotals {
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);

  return { subtotal, total: Math.max(0, subtotal + shipping - discount) };
}

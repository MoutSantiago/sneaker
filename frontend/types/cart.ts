import type { ProductPromotion } from './product';
/**
 * Ítem que se lista en el resumen del pedido.
 * @interface OrderSummaryItem
 */
export interface OrderSummaryItem {
  /** Identificador del ítem; se usa como key al listarlo. */
  id: number;
  /** Nombre que se muestra en la fila. */
  name: string;
  /** Importe de la fila en pesos, entero (89990 se muestra como $89.990). */
  price: number;
  /** Unidades de este ítem en el carrito; si es mayor que 1 se muestra junto al nombre. */
  quantity?: number;
}

/**
 * Totales calculados del resumen del pedido.
 * @interface OrderTotals
 */
export interface OrderTotals {
  /** Suma de los importes de los ítems, sin envío ni descuento. */
  subtotal: number;
  /** Importe a pagar: subtotal más envío menos descuento, nunca negativo. */
  total: number;
}

/**
 * Imagen de una variante tal como la devuelve el backend (GET /cart).
 */
export interface CartItemImage {
  width: number | null;
  height: number | null;
  url: string;
}

/**
 * Ítem de carrito devuelto por GET /cart: una variante del producto con su
 * cantidad y precio unitario en el carrito.
 */
export interface CartItemResponse extends ProductPromotion {
  id: number;
  product_id: number;
  size: number;
  color: string;
  stock: number;
  priority: number;
  price: number;
  image_id: number | null;
  image: CartItemImage | undefined;
  quantity: number;
  unit_price: number;
}

/**
 * Respuesta de GET /cart: lista de ítems, id del carrito y precio total.
 */
export interface CartResponse {
  items: CartItemResponse[];
  id: number;
  total_price: number;
}

/**
 * Respuesta de GET /cart/shipment.
 */
export interface ShipmentResponse {
  shipment: number;
}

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

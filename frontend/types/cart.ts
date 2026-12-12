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

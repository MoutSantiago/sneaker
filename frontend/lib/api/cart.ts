import { apiPrivate } from '../axios/private';
import type { CartResponse, ShipmentResponse } from '@/types';

const CART_BASE = '/cart';

/**
 * Obtiene el carrito del usuario autenticado (GET /cart).
 * Lanza si el usuario no está autenticado (401).
 */
export async function getCart(): Promise<CartResponse> {
  const res = await apiPrivate.get<CartResponse>(`${CART_BASE}`);
  return res.data;
}

/**
 * Agrega una variante al carrito del usuario (PUT /cart/add/:id).
 * Respecta el stock disponible. Devuelve 204 si se agregó correctamente.
 */
export async function addToCart(variantId: number): Promise<void> {
  await apiPrivate.put(`${CART_BASE}/add/${variantId}`);
}

/**
 * Reduce en 1 la cantidad de una variante del carrito (DELETE /cart/remove/:id).
 * Si era la única unidad, elimina el ítem completo.
 */
export async function removeFromCart(variantId: number): Promise<void> {
  await apiPrivate.delete(`${CART_BASE}/remove/${variantId}`);
}

/**
 * Elimina completamente una variante del carrito (DELETE /cart/delete/:id).
 */
export async function deleteFromCart(variantId: number): Promise<void> {
  await apiPrivate.delete(`${CART_BASE}/delete/${variantId}`);
}

/**
 * Obtiene el costo de envío del carrito (GET /cart/shipment).
 */
export async function getShipment(): Promise<ShipmentResponse> {
  const res = await apiPrivate.get<ShipmentResponse>(`${CART_BASE}/shipment`);
  return res.data;
}

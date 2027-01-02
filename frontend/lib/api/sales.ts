import { apiPublic } from '../axios/public';
import type { Sale } from '@/types';

/**
 * Pide las promociones a la API. Incluye las vencidas y las futuras,
 * porque GET /sale no filtra por vigencia.
 *
 * @param limit - Cantidad máxima de promociones.
 * @returns Las promociones, o un array vacío si la API falla.
 */
export async function getSales(limit: number = 100): Promise<Sale[]> {
  try {
    const res = await apiPublic.get<Sale[]>('/sale', { params: { limit } });
    return res.data;
  } catch {
    return [];
  }
}

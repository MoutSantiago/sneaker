'use server';

import { getCatalogProducts } from '@/lib/api/products';
import { parseCatalogQuery } from '@/lib/catalog-query';
import type { CatalogResponse } from '@/types';

/**
 * Server Action que devuelve una página de productos del catálogo para el botón "Cargar más".
 * Los argumentos de una Server Action llegan desde el navegador, así que no son confiables:
 * los filtros se vuelven a validar con parseCatalogQuery y la página se corrige si es inválida.
 *
 * @param params - Filtros y orden como parámetros de URL (ver buildCatalogParams).
 * @param page - Número de página pedida (entero mayor o igual a 1).
 * @returns Productos de la página y datos de paginación.
 */
export async function loadMoreProducts(
  params: Record<string, string>,
  page: number,
  limit?: number,
): Promise<CatalogResponse> {
  const safeParams = typeof params === 'object' && params !== null ? params : {};
  const safePage = Number.isInteger(page) && page >= 1 ? page : 1;
  const safeLimit = typeof limit === 'number' && Number.isInteger(limit) && limit >= 1 ? limit : 24;

  return getCatalogProducts(parseCatalogQuery(safeParams), safePage, safeLimit);
}

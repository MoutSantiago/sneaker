import { apiPublic } from '../axios/public';
import { buildCatalogParams } from '../catalog-query';
import type { CatalogFiltersResponse, CatalogQuery, CatalogResponse } from '@/types';

export async function getVariants() {
  try {
    const res = await apiPublic.get('/products/variants', {
      params: { limit: 12 },
    });
    return res.data;
  } catch {
    return [];
  }
}

/**
 * Pide a la API una página de productos del catálogo con los filtros y el orden dados.
 * Si la API falla devuelve una página vacía, como el resto de las funciones de este archivo.
 *
 * @param query - Selección de filtros y orden.
 * @param page - Número de página (empieza en 1).
 * @param limit - Cantidad de productos por página.
 * @returns Productos de la página y datos de paginación.
 */
export async function getCatalogProducts(
  query: CatalogQuery,
  page = 1,
  limit = 15,
): Promise<CatalogResponse> {
  try {
    const res = await apiPublic.get<CatalogResponse>('/products', {
      params: buildCatalogParams(query, { page, limit }),
    });
    return res.data;
  } catch {
    return { data: [], pagination: { total: 0, page, limit, totalPages: 0 } };
  }
}

/**
 * Pide a la API las opciones del panel de filtros con sus contadores.
 * Si la API falla devuelve el panel vacío.
 *
 * @param query - Selección actual de filtros.
 * @returns Opciones por grupo, total de productos y límites de los rangos.
 */
export async function getCatalogFilters(query: CatalogQuery): Promise<CatalogFiltersResponse> {
  try {
    const res = await apiPublic.get<CatalogFiltersResponse>('/products/filters', {
      params: buildCatalogParams(query),
    });
    return res.data;
  } catch {
    return {
      total: 0,
      types: [],
      categories: [],
      brands: [],
      colors: [],
      usages: [],
      price: { min: null, max: null },
      size: { min: null, max: null },
    };
  }
}

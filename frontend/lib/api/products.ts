import { apiPublic } from '../axios/public';
import { apiPrivate } from '../axios/private';
import { buildCatalogParams } from '../catalog-query';
import type { CatalogFiltersResponse, CatalogQuery, CatalogResponse } from '@/types';
import { Product, ReturnVariantsDto, HeaderFilters } from '@/types';

export async function getVariants(limit: number = 12) {
  try {
    const res = await apiPrivate.get<ReturnVariantsDto>('/products/variants', {
      params: { limit: limit },
    });
    return res.data;
  } catch {
    return { data: [], colors: [], pagination: { total: 0, page: 1, limit, totalPages: 0 } };
  }
}

export async function getFullProduct(id: number): Promise<Product | null> {
  try {
    const res = await apiPublic.get<Product>(`/products/${id}`);
    return res.data;
  } catch {
    return null;
  }
}

/**
 * Obtiene un producto completo con sus variantes y el campo `inCart` indicando
 * si cada variante está en el carrito del usuario autenticado.
 * Usa la instancia privada de axios para enviar el token de autenticación.
 *
 * @param id - ID del producto.
 * @returns Producto con variantes marcadas con `inCart`, o null si falla.
 */
export async function getFullProductWithCart(id: number): Promise<Product | null> {
  try {
    const res = await apiPrivate.get<Product>(`/products/${id}`);
    return res.data;
  } catch {
    return null;
  }
}

export async function getSimilarVariants(
  id: number,
  limit: number,
): Promise<ReturnVariantsDto | null> {
  try {
    const res = await apiPrivate.get<ReturnVariantsDto>(
      `/products/${id}/similar-variants`,
      { params: { limit: limit } },
    );
    return res.data;
  } catch {
    return null;
  }
}

export async function getFilters() {
  try {
    const res = await apiPublic.get<{ sizes: number[]; colors: string[] }>('/products/filters');
    return res.data ?? { sizes: [], colors: [] };
  } catch {
    return { sizes: [], colors: [] };
  }
}

export async function getHeaderFilters() {
  try {
    const res = await apiPublic.get<HeaderFilters>('/products/header-filters');
    return res.data;
  } catch {
    return {
      categories: [],
      productTypes: [],
      brands: [],
      sizes: [],
      colors: [],
      usages: [],
    };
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
    const res = await apiPrivate.get<CatalogResponse>('/products', {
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

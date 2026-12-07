import { apiPublic } from '../axios/public';
import { Product, ReturnVariantsDto, HeaderFilters } from '@/types';

export async function getVariants(limit: number = 12) {
  try {
    const res = await apiPublic.get<ReturnVariantsDto>('/products/variants', {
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

export async function getSimilarVariants(
  id: number,
  limit: number,
): Promise<ReturnVariantsDto | null> {
  try {
    const res = await apiPublic.get<ReturnVariantsDto>(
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

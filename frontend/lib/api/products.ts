import { apiPublic } from '../axios/public';

export async function getVariants(limit: number = 12) {
  try {
    const res = await apiPublic.get('/products/variants', {
      params: { limit: limit },
    });
    return res.data;
  } catch {
    return [];
  }
}

export async function getFullProduct(id: number) {
  try {
    const res = await apiPublic.get(`/products/${id}`);
    return res.data;
  } catch {
    return null;
  }
}

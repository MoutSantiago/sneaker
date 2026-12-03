import { apiPublic } from '../axios/public';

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

export async function getFullProduct(id: number) {
  try {
    const res = await apiPublic.get(`/products/${id}`);
    return res.data;
  } catch {
    return null;
  }
}

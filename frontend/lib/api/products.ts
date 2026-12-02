import { apiPublic } from '../axios/public';

export async function getVariants() {
  const res = await apiPublic.get('/products/variants', {
    params: { limit: 12 },
  });
  return res.data;
}

import { apiPublic } from '../axios/public';

export async function getBrands() {
  try {
    const res = await apiPublic.get('/brands');
    return res.data;
  } catch {
    return [];
  }
}

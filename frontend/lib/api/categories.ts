import { apiPublic } from '../axios/public';

export async function getCategories() {
  try {
    const res = await apiPublic.get('/categories');
    return res.data;
  } catch {
    return [];
  }
}

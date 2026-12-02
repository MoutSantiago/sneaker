import { apiPublic } from '../axios/public';

export async function getUsages() {
  try {
    const res = await apiPublic.get('/usages');
    return res.data;
  } catch {
    return [];
  }
}

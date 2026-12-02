import { apiPublic } from '../axios/public';

export async function getUsages() {
  const res = await apiPublic.get('/usages');
  return res.data;
}

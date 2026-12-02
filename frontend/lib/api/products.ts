import { apiPublic } from "../axios/public";

export async function getVariants() {
  try {
    const res = await apiPublic.get("/products/variants", {
      params: { limit: 12 },
    });
    return res.data;
  } catch {
    return { data: [] };
  }
}

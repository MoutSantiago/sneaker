/**
 * Representa una imagen asociada a una variante de producto.
 */
export interface ProductImage {
  id: number;
  object_key: string;
  mime_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  url: string;
  created_at: string;
}

/**
 * Representa una variante de producto.
 */
export interface ProductVariant {
  id: number;
  product_id: number;
  size: number;
  color: string;
  stock: number;
  priority: number;
  price: number;
  image_id: number | null;
  image: ProductImage | null;
  colors?: string[];
}

/**
 * Representa un producto completo con sus variantes, colores y talles.
 */
export interface Product {
  id: number;
  model: string;
  description: string | null;
  price: number;
  type: string;
  material: string | null;
  brand_id: number;
  brand: { name: string };
  variants: ProductVariant[];
  colors: string[];
  sizes: number[];
  usages?: string[];
  tags?: string[];
  categories?: string[];
}

/**
 * DTO de respuesta para variantes de productos (similar a ReturnVariantsDto del backend).
 */
export interface ReturnVariantsDto {
  data: Array<ProductVariant & { product: Product }>;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * Parámetros para la búsqueda de variantes similares.
 */
export interface SimilarVariantsQuery {
  id: number;
  limit?: number;
}

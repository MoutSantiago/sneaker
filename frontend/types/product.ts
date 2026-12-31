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

/** Campos de promoción: el backend solo los envía si hay una promoción vigente. */
export interface ProductPromotion {
  /** Precio final, con el descuento ya aplicado. */
  sale_price?: number;
  /** Porcentaje de descuento (0 a 100). */
  sale_percentage?: number;
}

/**
 * Representa una variante de producto.
 */
export interface ProductVariant extends ProductPromotion {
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
  /** Indica si la variante ya está en el carrito del usuario. */
  inCart?: boolean;
}

/**
 * Representa un producto completo con sus variantes, colores y talles.
 */
export interface Product extends ProductPromotion {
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

/**
 * Representa una marca proveniente de la base de datos.
 */
export interface Brand {
  id: number;
  name: string;
}

/**
 * Representa una categoría proveniente de la base de datos.
 */
export interface Category {
  id: number;
  name: string;
}

/**
 * Valores de filtro de variantes (talles y colores) disponibles en la base de datos.
 */
export interface FilterOptions {
  sizes: number[];
  colors: string[];
}

/**
 * Ítem de filtro del header (marca / categoría / uso).
 */
export interface HeaderFilterItem {
  id: number;
  name: string;
}

/**
 * Respuesta unificada del endpoint `GET /products/header-filters`
 * con todas las opciones de filtro del header en una sola consulta.
 */
export interface HeaderFilters {
  categories: HeaderFilterItem[];
  productTypes: string[];
  brands: HeaderFilterItem[];
  sizes: number[];
  colors: string[];
  usages: HeaderFilterItem[];
}

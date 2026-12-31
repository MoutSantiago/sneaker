import type { ProductPromotion } from './product';

/**
 * Tipos de producto que maneja el catálogo.
 */
export type ProductType = 'SHOELACE' | 'SHOE' | 'INSOLE' | 'SOCK';

/**
 * Campos por los que se puede ordenar el catálogo.
 */
export type SortField = 'model' | 'price';

/**
 * Sentido del orden del catálogo.
 */
export type SortOrder = 'asc' | 'desc';

/**
 * Imagen pública de un producto.
 * @interface CatalogImage
 */
export interface CatalogImage {
  width: number | null;
  height: number | null;
  url: string;
}

/**
 * Producto tal como lo devuelve GET /products.
 * El precio llega como texto porque el backend serializa el Decimal de la base.
 * @interface CatalogProduct
 */
export interface CatalogProduct extends ProductPromotion {
  id: number;
  model: string;
  description: string | null;
  price: string;
  type: ProductType;
  material: string | null;
  brand_id: number;
  image?: CatalogImage;
  /** Color de la variante cuya imagen se muestra. */
  color?: string;
  /** Colores en que se vende el producto. */
  colors?: string[];
  /** ID de la variante a agregar al carrito. Si no se provee, el ícono del carrito navega a /cart. */
  variantId?: number;
  /** Talle de la variante representativa cuya imagen se muestra. */
  size?: number;
  /** Indica si la variante ya está en el carrito del usuario. */
  inCart?: boolean;
}

/**
 * Datos de paginación de GET /products.
 * @interface CatalogPagination
 */
export interface CatalogPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Respuesta de GET /products.
 * @interface CatalogResponse
 */
export interface CatalogResponse {
  data: CatalogProduct[];
  pagination: CatalogPagination;
}

/**
 * Selección de filtros y orden del catálogo.
 * Es lo que se guarda en la URL: las listas vacías y los rangos sin definir no filtran.
 * @interface CatalogQuery
 */
export interface CatalogQuery {
  /** Texto de búsqueda; se aplica al modelo y a la marca del producto. */
  q?: string;
  brand: string[];
  type: ProductType[];
  color: string[];
  usage: string[];
  category: string[];
  minSize?: number;
  maxSize?: number;
  minPrice?: number;
  maxPrice?: number;
  sortBy: SortField;
  order: SortOrder;
}

/**
 * Opción de un filtro con la cantidad de productos que la cumplen.
 * @interface FilterOption
 */
export interface FilterOption {
  value: string;
  count: number;
}

/**
 * Límites de un filtro de rango. Son null cuando no hay datos.
 * @interface RangeBounds
 */
export interface RangeBounds {
  min: number | null;
  max: number | null;
}

/**
 * Respuesta de GET /products/filters.
 * @interface CatalogFiltersResponse
 */
export interface CatalogFiltersResponse {
  total: number;
  types: FilterOption[];
  categories: FilterOption[];
  brands: FilterOption[];
  colors: FilterOption[];
  usages: FilterOption[];
  price: RangeBounds;
  size: RangeBounds;
}

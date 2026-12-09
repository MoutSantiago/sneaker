import type { CatalogQuery, ProductType, RangeBounds, SortField, SortOrder } from '@/types';

/**
 * Parámetros tal como los entrega Next.js (`searchParams`): un texto, una lista o nada.
 */
export type RawParams = Record<string, string | string[] | undefined>;

/**
 * Tipos de producto válidos para el catálogo.
 */
export const PRODUCT_TYPES: readonly ProductType[] = ['SHOELACE', 'SHOE', 'INSOLE', 'SOCK'];

/**
 * Orden por defecto del catálogo (el mismo que aplica el backend).
 */
export const DEFAULT_SORT: { sortBy: SortField; order: SortOrder } = {
  sortBy: 'model',
  order: 'asc',
};

const LIST_KEYS = ['brand', 'type', 'color', 'usage', 'category'] as const;
const NUMBER_KEYS = ['minSize', 'maxSize', 'minPrice', 'maxPrice'] as const;

/**
 * Toma el primer valor de un parámetro que puede venir repetido.
 *
 * @param value - Valor del parámetro.
 * @returns El primer texto, o undefined si no había.
 */
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Convierte un parámetro en el texto de búsqueda.
 *
 * @param value - Valor del parámetro.
 * @returns El texto sin espacios en los extremos, o undefined si falta o queda vacío.
 */
function toText(value: string | string[] | undefined): string | undefined {
  const text = first(value)?.trim();
  return text ? text : undefined;
}

/**
 * Convierte un parámetro en una lista de textos sin repetidos.
 * Acepta "a,b", el parámetro repetido (`['a', 'b,c']`) y descarta espacios y vacíos.
 *
 * @param value - Valor del parámetro.
 * @returns Lista de textos limpios.
 */
function toList(value: string | string[] | undefined): string[] {
  const parts = Array.isArray(value) ? value : [value];
  const items = parts
    .flatMap((part) => (part ?? '').split(','))
    .map((item) => item.trim())
    .filter(Boolean);

  return Array.from(new Set(items));
}

/**
 * Convierte un parámetro en número.
 *
 * @param value - Valor del parámetro.
 * @returns El número, o undefined si falta o no es un número válido.
 */
function toNumber(value: string | string[] | undefined): number | undefined {
  const raw = first(value)?.trim();
  if (!raw) {
    return undefined;
  }

  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/**
 * Indica si un texto es un tipo de producto válido.
 *
 * @param value - Texto a revisar.
 * @returns true si es un ProductType.
 */
function isProductType(value: string): value is ProductType {
  return (PRODUCT_TYPES as readonly string[]).includes(value);
}

/**
 * Lee los filtros y el orden del catálogo desde los parámetros de la URL.
 * Descarta los valores inválidos en vez de fallar: un tipo desconocido o un número
 * mal escrito se ignoran, y el orden vuelve al valor por defecto.
 *
 * @param params - Parámetros de la URL (`searchParams`).
 * @returns Selección de filtros y orden lista para usar.
 */
export function parseCatalogQuery(params: RawParams): CatalogQuery {
  return {
    q: toText(params.q),
    brand: toList(params.brand),
    type: toList(params.type).filter(isProductType),
    color: toList(params.color),
    usage: toList(params.usage),
    category: toList(params.category),
    minSize: toNumber(params.minSize),
    maxSize: toNumber(params.maxSize),
    minPrice: toNumber(params.minPrice),
    maxPrice: toNumber(params.maxPrice),
    sortBy: first(params.sortBy) === 'price' ? 'price' : DEFAULT_SORT.sortBy,
    order: first(params.order) === 'desc' ? 'desc' : DEFAULT_SORT.order,
  };
}

/**
 * Arma los parámetros de URL (y de la API) a partir de la selección del catálogo.
 * Las listas se unen con comas y se omite todo lo que no filtra o es el orden por defecto,
 * así las URLs quedan cortas. Los nombres coinciden con los de GET /products.
 *
 * @param query - Selección de filtros y orden.
 * @param extra - Página y cantidad por página, solo para pedir datos a la API.
 * @returns Objeto con los parámetros que hay que enviar.
 */
export function buildCatalogParams(
  query: CatalogQuery,
  extra: { page?: number; limit?: number } = {},
): Record<string, string> {
  const params: Record<string, string> = {};

  if (query.q) {
    params.q = query.q;
  }

  for (const key of LIST_KEYS) {
    if (query[key].length > 0) {
      params[key] = query[key].join(',');
    }
  }

  for (const key of NUMBER_KEYS) {
    const value = query[key];
    if (value !== undefined) {
      params[key] = String(value);
    }
  }

  if (query.sortBy !== DEFAULT_SORT.sortBy) {
    params.sortBy = query.sortBy;
  }

  if (query.order !== DEFAULT_SORT.order) {
    params.order = query.order;
  }

  if (extra.page !== undefined) {
    params.page = String(extra.page);
  }

  if (extra.limit !== undefined) {
    params.limit = String(extra.limit);
  }

  return params;
}

/**
 * Arma la dirección del catálogo (`/search`) para una selección de filtros y orden.
 * Es la misma selección que lee parseCatalogQuery, así que sirve para los enlaces y para la
 * `key` de la grilla. Las comas de las listas se dejan sin codificar para que la URL se lea bien.
 *
 * @param query - Selección de filtros y orden.
 * @returns La ruta con sus parámetros, o `/search` si no hay nada que poner.
 */
export function buildSearchHref(query: CatalogQuery): string {
  const search = new URLSearchParams(buildCatalogParams(query)).toString().replace(/%2C/g, ',');
  return search ? `/search?${search}` : '/search';
}

/**
 * Grupos de filtros que se eligen con checkboxes.
 */
export type FilterGroup = 'brand' | 'type' | 'color' | 'usage' | 'category';

/**
 * Indica si un valor está elegido dentro de un grupo de filtros.
 *
 * @param query - Selección de filtros y orden.
 * @param group - Grupo de filtros.
 * @param value - Valor a buscar.
 * @returns true si el valor está elegido.
 */
export function isFilterSelected(query: CatalogQuery, group: FilterGroup, value: string): boolean {
  return (query[group] as string[]).includes(value);
}

/**
 * Agrega un valor a un grupo de filtros, o lo saca si ya estaba. No modifica la selección
 * original. Un tipo de producto inválido se ignora y devuelve la selección sin cambios.
 *
 * @param query - Selección de filtros y orden.
 * @param group - Grupo de filtros.
 * @param value - Valor a agregar o sacar.
 * @returns Nueva selección.
 */
export function toggleFilterValue(
  query: CatalogQuery,
  group: FilterGroup,
  value: string,
): CatalogQuery {
  if (group === 'type') {
    if (!isProductType(value)) {
      return query;
    }

    const next = query.type.includes(value)
      ? query.type.filter((item) => item !== value)
      : [...query.type, value];
    return { ...query, type: next };
  }

  const next = query[group].includes(value)
    ? query[group].filter((item) => item !== value)
    : [...query[group], value];
  return { ...query, [group]: next };
}

/**
 * Rangos que se eligen con un slider.
 */
export type RangeGroup = 'price' | 'size';

/**
 * Lee los límites elegidos de un rango.
 *
 * @param query - Selección de filtros y orden.
 * @param range - Rango a leer.
 * @returns Mínimo y máximo elegidos; sin valor significa "sin límite".
 */
export function getRangeValues(
  query: CatalogQuery,
  range: RangeGroup,
): { min?: number; max?: number } {
  return range === 'price'
    ? { min: query.minPrice, max: query.maxPrice }
    : { min: query.minSize, max: query.maxSize };
}

/**
 * Cambia los límites de un rango. No modifica la selección original.
 *
 * @param query - Selección de filtros y orden.
 * @param range - Rango a cambiar.
 * @param min - Nuevo mínimo; sin valor quita el límite.
 * @param max - Nuevo máximo; sin valor quita el límite.
 * @returns Nueva selección.
 */
export function setRangeValues(
  query: CatalogQuery,
  range: RangeGroup,
  min?: number,
  max?: number,
): CatalogQuery {
  return range === 'price'
    ? { ...query, minPrice: min, maxPrice: max }
    : { ...query, minSize: min, maxSize: max };
}

/**
 * Calcula el mínimo, el máximo y el paso de un slider a partir de los límites de la API.
 * El precio se redondea hacia afuera para que entren todos los productos y el talle avanza
 * de a medio punto.
 *
 * @param range - Rango del slider.
 * @param bounds - Límites devueltos por GET /products/filters.
 * @returns Límites y paso del slider, o null si no hay datos o hay un único valor.
 */
export function getSliderBounds(
  range: RangeGroup,
  bounds: RangeBounds,
): { min: number; max: number; step: number } | null {
  if (bounds.min === null || bounds.max === null) {
    return null;
  }

  const isPrice = range === 'price';
  const min = isPrice ? Math.floor(bounds.min) : bounds.min;
  const max = isPrice ? Math.ceil(bounds.max) : bounds.max;

  return max > min ? { min, max, step: isPrice ? 1 : 0.5 } : null;
}

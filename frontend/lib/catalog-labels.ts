import type { FilterGroup } from './catalog-query';
import type { SortField, SortOrder } from '@/types';

/**
 * Nombres en español de los colores de la base de datos.
 */
const COLOR_LABELS = new Map<string, string>([
  ['black', 'Negro'],
  ['white', 'Blanco'],
  ['grey', 'Gris'],
  ['gray', 'Gris'],
  ['red', 'Rojo'],
  ['blue', 'Azul'],
  ['green', 'Verde'],
  ['pink', 'Rosa'],
  ['orange', 'Naranja'],
  ['yellow', 'Amarillo'],
  ['purple', 'Violeta'],
  ['brown', 'Marrón'],
  ['beige', 'Beige'],
  ['tan', 'Tostado'],
  ['navy-blue', 'Azul marino'],
  ['burgundy', 'Bordó'],
  ['olive-green', 'Verde oliva'],
  ['light-blue', 'Celeste'],
  ['cream', 'Crema'],
  ['off-white', 'Blanco roto'],
  ['gold', 'Dorado'],
  ['silver', 'Plateado'],
]);

/**
 * Nombres en español de los usos.
 */
const USAGE_LABELS = new Map<string, string>([
  ['running', 'Running'],
  ['training', 'Entrenamiento'],
  ['basketball', 'Básquet'],
  ['skate', 'Skate'],
  ['casual', 'Casual'],
  ['hiking', 'Senderismo'],
  ['football', 'Fútbol'],
  ['lifestyle', 'Lifestyle'],
]);

/**
 * Nombres en español de los tipos de producto ("Artículos" en el diseño).
 */
const TYPE_LABELS = new Map<string, string>([
  ['SHOE', 'Zapatillas'],
  ['SHOELACE', 'Cordones'],
  ['INSOLE', 'Plantillas'],
  ['SOCK', 'Medias'],
]);

/**
 * Unifica mayúsculas, espacios y guiones bajos para buscar en las tablas de nombres.
 *
 * @param value - Valor tal como viene de la API.
 * @returns Valor en minúsculas y con guiones.
 */
function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
}

/**
 * Devuelve el nombre que se muestra en el panel de filtros para un valor de la API.
 * Colores, usos y tipos se traducen; marcas y categorías ya vienen con su nombre.
 * Si el valor no está en la tabla, se muestra tal cual.
 *
 * @param group - Grupo de filtros al que pertenece el valor.
 * @param value - Valor tal como viene de la API.
 * @returns Nombre para mostrar.
 */
export function getFilterLabel(group: FilterGroup, value: string): string {
  switch (group) {
    case 'color':
      return COLOR_LABELS.get(normalize(value)) ?? value;
    case 'usage':
      return USAGE_LABELS.get(normalize(value)) ?? value;
    case 'type':
      return TYPE_LABELS.get(value) ?? value;
    case 'brand':
    case 'category':
      return value;
  }
}

/**
 * Opciones del selector de orden del catálogo. El `value` identifica la combinación de
 * campo y sentido; la primera es el orden por defecto de la API.
 */
export const SORT_OPTIONS: {
  value: string;
  label: string;
  sortBy: SortField;
  order: SortOrder;
}[] = [
  { value: 'model-asc', label: 'Nombre: A-Z', sortBy: 'model', order: 'asc' },
  { value: 'model-desc', label: 'Nombre: Z-A', sortBy: 'model', order: 'desc' },
  { value: 'price-asc', label: 'Precio: menor a mayor', sortBy: 'price', order: 'asc' },
  { value: 'price-desc', label: 'Precio: mayor a menor', sortBy: 'price', order: 'desc' },
];

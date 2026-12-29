import Link from 'next/link';
import { buildSearchHref } from '@/lib/catalog-query';
import type { FilterOption, ProductType, TypeChipsProps } from '@/types';
import styles from './TypeChips.module.css';

/**
 * Chips: TODO (sin filtro de tipo), ZAPATILLAS y ACCESORIOS (cordones, plantillas
 * y medias).
 */
const CHIPS: { key: string; label: string; types: ProductType[] }[] = [
  { key: 'all', label: 'TODO', types: [] },
  { key: 'shoes', label: 'ZAPATILLAS', types: ['SHOE'] },
  { key: 'accessories', label: 'ACCESORIOS', types: ['SHOELACE', 'INSOLE', 'SOCK'] },
];

/**
 * Indica si dos listas de tipos tienen los mismos elementos, sin importar el orden.
 *
 * @param a - Primera lista.
 * @param b - Segunda lista.
 * @returns true si contienen lo mismo.
 */
function sameTypes(a: ProductType[], b: ProductType[]): boolean {
  return a.length === b.length && a.every((type) => b.includes(type));
}

/**
 * Suma los productos de los tipos pedidos. Una lista vacía significa "todos los tipos".
 *
 * @param options - Opciones del filtro por tipo con sus contadores.
 * @param wanted - Tipos que se quieren contar.
 * @returns Cantidad de productos.
 */
function countOf(options: FilterOption[], wanted: ProductType[]): number {
  return options
    .filter((option) => wanted.length === 0 || wanted.some((type) => type === option.value))
    .reduce((sum, option) => sum + option.count, 0);
}

/**
 * Chips para filtrar el catálogo por tipo de producto, con la cantidad de productos de cada uno.
 * Cada chip es un enlace a la misma búsqueda con otro tipo: conserva el resto de los filtros.
 *
 * @component
 * @param {TypeChipsProps} props - Props de los chips
 * @param {CatalogQuery} props.query - Filtros y orden actuales
 * @param {FilterOption[]} props.types - Opciones por tipo con sus contadores
 * @returns {JSX.Element} Navegación con los chips
 */
export default function TypeChips({ query, types }: TypeChipsProps) {
  return (
    <nav aria-label='Tipo de producto' data-testid='type-chips'>
      <ul className={styles['chips']}>
        {CHIPS.map((chip) => {
          const active = sameTypes(query.type, chip.types);

          return (
            <li key={chip.key}>
              <Link
                href={buildSearchHref({ ...query, type: chip.types })}
                className={`${styles['chip']} ${active ? styles['chip--active'] : ''}`}
                aria-current={active ? 'true' : undefined}
                data-testid={`type-chip-${chip.key}`}
              >
                {`${chip.label} [${countOf(types, chip.types)}]`}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

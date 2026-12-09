import ProductGrid from './ProductGrid';
import FiltersPanel from './FiltersPanel';
import SortSelect from './SortSelect';
import TypeChips from './TypeChips';
import { getCatalogFilters, getCatalogProducts } from '@/lib/api/products';
import { buildSearchHref, parseCatalogQuery } from '@/lib/catalog-query';
import type { CatalogContentProps } from '@/types';
import styles from './CatalogContent.module.css';
import CatalogLayout from './CatalogLayout';

/**
 * Contenido de la página del catálogo: barra con buscador y filtros, cantidad de resultados, chips de tipo y grilla.
 * Es un componente de servidor: lee los filtros de la URL y pide los datos a la API.
 * La grilla recibe como `key` la dirección de la búsqueda, así que al cambiar los filtros o el
 * orden arranca de cero en vez de arrastrar los productos cargados con "Cargar más".
 *
 * @component
 * @param {CatalogContentProps} props - Props del contenido
 * @param {Promise<Record<string, string | string[] | undefined>>} props.searchParams - Parámetros
 * de la URL
 * @returns {Promise<JSX.Element>} Encabezado y grilla del catálogo
 */
export default async function CatalogContent({ searchParams }: CatalogContentProps) {
  const query = parseCatalogQuery(await searchParams);
  const [catalog, filters] = await Promise.all([
    getCatalogProducts(query),
    getCatalogFilters(query),
  ]);
  const { total } = catalog.pagination;

  return (
    <CatalogLayout query={query} panel={<FiltersPanel query={query} filters={filters} />}>
      <header className={styles['header']}>
        <div className={styles['heading']}>
          <h1 className={styles['count']} data-testid='catalog-count'>
            {total === 1 ? '1 resultado' : `${total} resultados`}
          </h1>
          <TypeChips query={query} types={filters.types} />
        </div>
        <SortSelect query={query} />
      </header>

      <ProductGrid key={buildSearchHref(query)} initial={catalog} query={query} />
    </CatalogLayout>
  );
}

'use client';

import { useEffect, useState } from 'react';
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
 * Es un componente de cliente para poder enviar el token de autenticación con la petición al
 * catálogo y que el backend calcule `inCart` correctamente. La grilla recibe como `key` la
 * dirección de la búsqueda, así que al cambiar los filtros o el orden arranca de cero en vez de
 * arrastrar los productos cargados con "Cargar más".
 *
 * @component
 * @param {CatalogContentProps} props - Props del contenido
 * @param {Record<string, string | string[] | undefined>} props.searchParams - Parámetros
 * de la URL
 * @returns {JSX.Element} Encabezado y grilla del catálogo
 */
export default function CatalogContent({ searchParams }: CatalogContentProps) {
  const query = parseCatalogQuery(searchParams);
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof getCatalogProducts>> | null>(null);
  const [filters, setFilters] = useState<Awaited<ReturnType<typeof getCatalogFilters>> | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getCatalogProducts(query), getCatalogFilters(query)]).then(
      ([cat, filt]) => {
        if (!cancelled) {
          setCatalog(cat);
          setFilters(filt);
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [query]);

  if (!catalog || !filters) {
    return <p className={styles['catalog__loading']}>Cargando productos…</p>;
  }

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

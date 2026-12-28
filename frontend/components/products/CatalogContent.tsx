'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import ProductGrid from './ProductGrid';
import FiltersPanel from './FiltersPanel';
import SortSelect from './SortSelect';
import TypeChips from './TypeChips';
import { getCatalogFilters, getCatalogProducts } from '@/lib/api/products';
import { buildSearchHref, parseCatalogQuery } from '@/lib/catalog-query';
import styles from './CatalogContent.module.css';
import CatalogLayout from './CatalogLayout';

/**
 * Cuerpo del contenido del catálogo: lee los parámetros de la URL, consulta productos y filtros,
 * y renderiza la UI. Se monta de nuevo cada vez que cambia la URL (gracias a la `key` del
 * componente padre), así los datos siempre coinciden con el filtro seleccionado.
 *
 * @component
 * @returns {JSX.Element} Encabezado y grilla del catálogo
 */
function CatalogContentBody() {
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();
  const query = useMemo(
    () => parseCatalogQuery(Object.fromEntries(searchParams.entries())),
    [searchParamsString],
  );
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

/**
 * Contenido de la página del catálogo: barra con buscador y filtros, cantidad de resultados, chips de tipo y grilla.
 * Es un componente de cliente para poder enviar el token de autenticación con la petición al
 * catálogo y que el backend calcule `inCart` correctamente. La grilla recibe como `key` la
 * dirección de la búsqueda, así que al cambiar los filtros o el orden arranca de cero en vez de
 * arrastrar los productos cargados con "Cargar más".
 *
 * Lee los parámetros directamente de la URL con `useSearchParams`. La `key` basada en
 * `pathname + searchParams` fuerza un remount completo al cambiar de filtro, evitando que
 * Next.js reutilice el componente con datos viejos (caché de navegación de cliente).
 *
 * @component
 * @returns {JSX.Element} Encabezado y grilla del catálogo
 */
export default function CatalogContent() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const urlKey = `${pathname}?${searchParams.toString()}`;
  return <CatalogContentBody key={urlKey} />;
}

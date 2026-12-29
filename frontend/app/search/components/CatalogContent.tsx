'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import ProductGrid from './ProductGrid';
import FiltersPanel from './FiltersPanel';
import SortSelect from './SortSelect';
import TypeChips from './TypeChips';
import CatalogLayout from './CatalogLayout';
import { getCatalogFilters, getCatalogProducts } from '@/lib/api/products';
import { buildSearchHref, parseCatalogQuery } from '@/lib/catalog-query';
import type { CatalogQuery, ProductType, SortField, SortOrder } from '@/types';
import styles from './CatalogContent.module.css';

/**
 * Quita el filtro de tipo de una query de catálogo. El tipo se maneja aparte
 * (solo en cliente, sin llamada a la API).
 */
function queryWithoutType(query: CatalogQuery): CatalogQuery {
  const { type, ...rest } = query;
  return { ...rest, type: [] } as CatalogQuery;
}

function CatalogContentBody({
  initialQuery,
}: {
  initialQuery: CatalogQuery;
}) {
  // Los filtros que viajan a la API (sin el tipo de producto).
  const [apiQuery, setApiQuery] = useState<CatalogQuery>(() =>
    queryWithoutType(initialQuery),
  );
  // Tipos de producto seleccionados para filtrar en cliente (TODO / ZAPATILLAS / ACCESORIOS).
  const [selectedTypes, setSelectedTypes] = useState<ProductType[]>(() =>
    initialQuery.type,
  );
  const [catalog, setCatalog] = useState<
    Awaited<ReturnType<typeof getCatalogProducts>> | null
  >(null);
  const [filters, setFilters] = useState<
    Awaited<ReturnType<typeof getCatalogFilters>> | null
  >(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getCatalogProducts(apiQuery), getCatalogFilters(apiQuery)]).then(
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
  }, [apiQuery]);

  /**
   * Se llama cuando cambian filtros que sí viajan a la API
   * (marca, color, precio, talle, uso, categoría). No toca la URL:
   * solo actualiza la consulta y pide los datos.
   */
  const handleFilterChange = useCallback((next: CatalogQuery) => {
    setApiQuery(queryWithoutType(next));
  }, []);

  /**
   * Se llama al cambiar el orden. Consulta la API con el nuevo orden,
   * sin tocar la URL.
   */
  const handleSortChange = useCallback(
    (sortBy: SortField, order: SortOrder) => {
      setApiQuery((current) => ({ ...current, sortBy, order }));
    },
    [],
  );

  /**
   * Se llama al enviar el buscador. Consulta la API con el nuevo texto,
   * sin tocar la URL.
   */
  const handleSearch = useCallback((q: string | undefined) => {
    setApiQuery((current) => ({ ...current, q }));
  }, []);

  /**
   * Se llama al cambiar el chip de tipo. Solo filtra la lista ya cargada
   * en el cliente, sin llamar a la API ni tocar la URL.
   */
  const handleTypeChange = useCallback((next: ProductType[]) => {
    setSelectedTypes(next);
  }, []);

  if (!catalog || !filters) {
    return <p className={styles['catalog__loading']}>Cargando productos…</p>;
  }

  const displayed = catalog.data.filter(
    (product) =>
      selectedTypes.length === 0 || selectedTypes.includes(product.type),
  );
  const total = displayed.length;

  return (
    <CatalogLayout
      query={apiQuery}
      onSearch={handleSearch}
      panel={<FiltersPanel query={apiQuery} filters={filters} onChange={handleFilterChange} />}
    >
      <header className={styles['header']}>
        <div className={styles['heading']}>
          <h1 className={styles['count']} data-testid='catalog-count'>
            {total === 1 ? '1 resultado' : `${total} resultados`}
          </h1>
          <TypeChips
            query={{ ...apiQuery, type: selectedTypes }}
            types={filters.types}
            onChange={handleTypeChange}
          />
        </div>
        <SortSelect query={apiQuery} onChange={handleSortChange} />
      </header>

      <ProductGrid
        key={buildSearchHref(apiQuery)}
        initial={catalog}
        query={apiQuery}
        types={selectedTypes}
      />
    </CatalogLayout>
  );
}

/**
 * Página pública del catálogo (`/search`).
 *
 * La URL se lee una sola vez al montar (deep linking: si se accede con filtros
 * desde otra página, esos filtros se aplican inicialmente). Después de eso, los
 * cambios de filtro se resuelven con una llamada a la API sin reemplazar la URL
 * ni recargar la página. Los chips TODO / ZAPATILLAS / ACCESORIOS filtran la
 * lista de productos ya cargada en el cliente, sin llamada a la API.
 *
 * @component
 * @returns {JSX.Element} Página del catálogo.
 */
export default function CatalogContent() {
  const searchParams = useSearchParams();
  const [initialQuery] = useState<CatalogQuery>(() =>
    parseCatalogQuery(Object.fromEntries(searchParams.entries())),
  );

  return <CatalogContentBody initialQuery={initialQuery} />;
}

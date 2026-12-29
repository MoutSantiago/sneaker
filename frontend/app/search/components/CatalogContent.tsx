'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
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
 * (persiste en la URL, pero no viaja a la API: se filtra en cliente).
 */
function queryWithoutType(query: CatalogQuery): CatalogQuery {
  const rest = { ...query };
  rest.type = [];
  return rest;
}

function CatalogContentBody({
  query,
  router,
}: {
  query: CatalogQuery;
  router: ReturnType<typeof useRouter>;
}) {
  // Los filtros que viajan a la API (sin el tipo de producto). Derivado de la URL:
  // la URL es la fuente de verdad, así que no hay un estado separado que se desface.
  const apiQuery = useMemo(() => queryWithoutType(query), [query]);

  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof getCatalogProducts>> | null>(
    null,
  );
  const [filters, setFilters] = useState<Awaited<ReturnType<typeof getCatalogFilters>> | null>(
    null,
  );

  // Sincroniza con la API cuando cambia la selección de filtros. Es el único
  // lugar donde se llama a setState en respuesta a datos externos (la API), lo
  // cual es el uso legítimo de useEffect.
  useEffect(() => {
    let cancelled = false;
    Promise.all([getCatalogProducts(apiQuery), getCatalogFilters(apiQuery)]).then(([cat, filt]) => {
      if (!cancelled) {
        setCatalog(cat);
        setFilters(filt);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [apiQuery]);

  /**
   * Se llama cuando cambian filtros que sí viajan a la API
   * (marca, color, precio, talle, uso, categoría). Actualiza la URL para que
   * los filtros sean compartibles y reactivos, y pide los datos con la nueva
   * selección.
   */
  const handleFilterChange = useCallback(
    (next: CatalogQuery) => {
      // next ya trae type: [] (el panel no maneja tipo), así que restauramos la
      // selección de tipos actual para no perderla en la URL.
      const nextWithTypes = { ...next, type: query.type };
      router.push(buildSearchHref(nextWithTypes), { scroll: false });
    },
    [router, query.type],
  );

  /**
   * Se llama al cambiar el orden. Actualiza la URL y pide los datos con el
   * nuevo orden.
   */
  const handleSortChange = useCallback(
    (sortBy: SortField, order: SortOrder) => {
      const next = { ...apiQuery, sortBy, order, type: query.type };
      router.push(buildSearchHref(next), { scroll: false });
    },
    [apiQuery, router, query.type],
  );

  /**
   * Se llama al enviar el buscador. Actualiza la URL y pide los datos con el
   * nuevo texto de búsqueda.
   */
  const handleSearch = useCallback(
    (q: string | undefined) => {
      const next = { ...apiQuery, q, type: query.type };
      router.push(buildSearchHref(next), { scroll: false });
    },
    [apiQuery, router, query.type],
  );

  /**
   * Se llama al cambiar el chip de tipo. Solo filtra la lista ya cargada
   * en el cliente, sin llamar a la API, y actualiza la URL.
   */
  const handleTypeChange = useCallback(
    (next: ProductType[]) => {
      const nextQuery = { ...apiQuery, type: next };
      router.push(buildSearchHref(nextQuery), { scroll: false });
    },
    [apiQuery, router],
  );

  // La `key` solo incorpora los IDs de los productos de `catalog`, así que
  // ProductGrid solo se remonta cuando llegan datos nuevos de la API. No se
  // remonta solo por cambiar el filtro en la URL (eso causaba un parpadeo:
  // desmontar con productos viejos, volver a montar cuando llegaban los nuevos).
  const gridKey = useMemo(
    () => (catalog ? catalog.data.map((p) => p.id).join(',') : 'loading'),
    [catalog],
  );

  if (!catalog || !filters) {
    return <p className={styles['catalog__loading']}>Cargando productos…</p>;
  }

  const displayed = catalog.data.filter(
    (product) => query.type.length === 0 || query.type.includes(product.type),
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
            query={{ ...apiQuery, type: query.type }}
            types={filters.types}
            onChange={handleTypeChange}
          />
        </div>
        <SortSelect query={apiQuery} onChange={handleSortChange} />
      </header>

      <ProductGrid key={gridKey} initial={catalog} query={apiQuery} types={query.type} />
    </CatalogLayout>
  );
}

/**
 * Página pública del catálogo (`/search`).
 *
 * Los filtros y el orden viajan en la URL, que es la fuente de verdad:
 * `CatalogContent` lee `useSearchParams` de forma reactiva y cada cambio de
 * filtro actualiza la URL con `router.push`, así los productos se refrescan
 * inmediatamente sin desfase. Se envuelve en `<Suspense>` (desde `page.tsx`)
 * para permitir el prerenderizado sin bloquear en datos de runtime.
 *
 * @component
 * @returns {JSX.Element} Página del catálogo.
 */
export default function CatalogContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const query = useMemo(
    () => parseCatalogQuery(Object.fromEntries(searchParams.entries())),
    [searchParams],
  );

  return <CatalogContentBody query={query} router={router} />;
}

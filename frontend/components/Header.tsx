'use client';

import { useState, useCallback, useRef, useEffect, forwardRef } from 'react';
import Image from 'next/image';
import logo from '@/public/sneaker_logo.svg';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getHeaderFilters } from '@/lib/api/products';
import { HeaderFilters } from '@/types';
import styles from './Header.module.css';
import { FilterPanel, FilterType } from './FilterPanel';
import { SearchOverlay } from './SearchOverlay';
import { IconRow } from './IconRow';

const FILTER_ANIMATION_MS = 300;
type FilterState = 'closed' | 'open' | 'closing';

/**
 * Barra de navegación principal.
 * Componente de composición que delega en subcomponentes:
 *  - FilterPanel: panel de filtros (categorías, marcas, variantes) con animación
 *  - SearchOverlay: buscador con overlay, foco, Escape y dropdown
 *  - IconRow: iconos de asistente, favoritos, carrito y perfil (delegado a AuthButtons)
 *
 * @param {{ onProfileToggle?: () => void }} props - Props del header
 * @param {() => void} [props.onProfileToggle] - Abre o cierra el modal de perfil
 * @returns {JSX.Element} Header con navegación, filtros y buscador
 */
function Header(
  { onProfileToggle }: { onProfileToggle?: () => void },
  ref: React.ForwardedRef<HTMLHeadingElement>,
) {
  const router = useRouter();
  // En el catálogo la barra de búsqueda ya está en la página: no hace falta la lupa.
  const pathname = usePathname();
  const hasCatalogSearch = pathname === '/search';
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [filterState, setFilterState] = useState<FilterState>('closed');
  const [filterType, setFilterType] = useState<FilterType>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Todos los datos de filtros provienen de la base de datos (vía endpoint unificado).
  const [filters, setFilters] = useState<HeaderFilters>({
    categories: [],
    productTypes: [],
    brands: [],
    sizes: [],
    colors: [],
    usages: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const data = await getHeaderFilters();
        if (!mounted) return;
        setFilters(
          data ?? {
            categories: [],
            productTypes: [],
            brands: [],
            sizes: [],
            colors: [],
            usages: [],
          },
        );
      } catch {
        if (!mounted) return;
        // Error de carga: se degradan a paneles vacíos sin romper el layout.
        setFilters({
          categories: [],
          productTypes: [],
          brands: [],
          sizes: [],
          colors: [],
          usages: [],
        });
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const isFilterOpen = filterState === 'open';
  const isFilterMounted = filterState !== 'closed';
  const isCategoriasOpen = filterType === 'categorias' && isFilterOpen;
  const isMarcasOpen = filterType === 'marcas' && isFilterOpen;
  const isVariantesOpen = filterType === 'variantes' && isFilterOpen;

  // Cuando empieza a cerrarse, esperamos que termine la animación y recién ahí lo desmontamos
  useEffect(() => {
    if (filterState !== 'closing') return;
    const timer = setTimeout(() => setFilterState('closed'), FILTER_ANIMATION_MS);
    return () => clearTimeout(timer); // si se vuelve a abrir mientras cierra, se cancela
  }, [filterState]);

  const closeFilter = useCallback(
    () => setFilterState((current) => (current === 'open' ? 'closing' : current)),
    [],
  );

  const handleFilterButtonClick = useCallback(
    (type: 'categorias' | 'marcas' | 'variantes') => {
      if (filterType === type && isFilterOpen) {
        closeFilter();
      } else {
        setFilterType(type);
        setFilterState('open');
      }
    },
    [filterType, isFilterOpen, closeFilter],
  );

  const openSearch = useCallback(() => {
    closeFilter(); // el panel también sale con animación
    setIsOpen(true);
  }, [closeFilter]);

  const goToSearch = useCallback(
    (text: string) => {
      const value = text.trim();
      if (!value) return;
      router.push(`/search?q=${encodeURIComponent(value)}`);
      setIsOpen(false);
    },
    [router],
  );

  const handleFilterSelect = useCallback(
    (param: string, value: string) => {
      router.push(`/search?${param}=${encodeURIComponent(value)}`);
      closeFilter();
    },
    [router, closeFilter],
  );

  const handleSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      goToSearch(query);
    },
    [goToSearch, query],
  );

  const handleInputChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
  }, []);

  return (
    <>
      <header ref={ref} className={styles.header} data-testid='header'>
        <Link href={'/'}>
          <Image
            className={styles['header--icon']}
            src={logo}
            alt='Logo de sneaker'
            data-testid='header-logo'
          ></Image>
        </Link>

        {!hasCatalogSearch && (
          <ul
            className={`${styles['header__list']} ${styles['list--filter']}`}
            data-testid='header-categories'
          >
            <li>
              <button
                type='button'
                className={styles['header--link-button']}
                onClick={() => handleFilterButtonClick('categorias')}
                aria-haspopup='true'
                aria-expanded={isCategoriasOpen}
                aria-controls='filter-panel'
                data-testid='header-categories-button'
              >
                Categorias
              </button>
            </li>
            <li>
              <button
                type='button'
                className={styles['header--link-button']}
                onClick={() => handleFilterButtonClick('marcas')}
                aria-haspopup='true'
                aria-expanded={isMarcasOpen}
                aria-controls='filter-panel'
                data-testid='header-marcas-button'
              >
                Marcas
              </button>
            </li>
            <li>
              <button
                type='button'
                className={styles['header--link-button']}
                onClick={() => handleFilterButtonClick('variantes')}
                aria-haspopup='true'
                aria-expanded={isVariantesOpen}
                aria-controls='filter-panel'
                data-testid='header-variantes-button'
              >
                Variantes
              </button>
            </li>
          </ul>
        )}

        <ul
          className={`${styles['header__list']} ${styles['list--icons']}`}
          data-testid='header-icons'
        >
          {!hasCatalogSearch && (
            <li>
              <button
                type='button'
                className={styles['header--icon-button']}
                onClick={openSearch}
                aria-label='Abrir buscador'
                aria-haspopup='dialog'
                aria-expanded={isOpen}
                data-testid='icon-search'
              >
                <span className={`icon icon--primary ${styles['icon--search']}`}></span>
              </button>
            </li>
          )}
          <IconRow onProfileToggle={onProfileToggle} />
        </ul>

        <FilterPanel
          isOpen={isFilterMounted}
          isClosing={filterState === 'closing'}
          filterType={filterType}
          filters={filters}
          loading={loading}
          onSelect={handleFilterSelect}
          onClose={closeFilter}
        />

        {isFilterOpen && (
          <div
            className={styles['filter--backdrop']}
            onClick={closeFilter}
            data-testid='filter-overlay'
          />
        )}

        <SearchOverlay
          isOpen={isOpen}
          query={query}
          onChange={handleInputChange}
          onSubmit={handleSubmit}
          onClose={() => setIsOpen(false)}
          onSearch={goToSearch}
          onClear={() => setQuery('')}
          inputRef={inputRef}
        />
      </header>
    </>
  );
}

const HeaderWithRef = forwardRef(Header);
export default HeaderWithRef;

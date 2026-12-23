'use client';

import { useState, useCallback, useRef, useEffect, forwardRef } from 'react';
import Image from 'next/image';
import logo from '@/public/sneaker_logo.svg';
import nikeLogo from '@/public/nike.svg';
import adidasLogo from '@/public/adidas.svg';
import reebokLogo from '@/public/reebok.svg';
import pumaLogo from '@/public/puma.svg';
import converseLogo from '@/public/converse.svg';
import newBalanceLogo from '@/public/new_balance.svg';
import underArmourLogo from '@/public/under_armour.svg';
import vansLogo from '@/public/vans.svg';
import styles from './Header.module.css';
import SearchInput from '@/components/SearchInput';
import colorStyles from '@/components/products/Colors.module.css';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getHeaderFilters } from '@/lib/api/products';
import { HeaderFilters } from '@/types';

const FILTER_ANIMATION_MS = 300;
type FilterState = 'closed' | 'open' | 'closing';
type FilterType = 'categorias' | 'marcas' | 'variantes' | null;

// Logos de marca por nombre (recurso de presentación; el listado de marcas viene de la DB).
const BRAND_LOGOS: Record<string, typeof nikeLogo> = {
  Nike: nikeLogo,
  Adidas: adidasLogo,
  Reebok: reebokLogo,
  Puma: pumaLogo,
  Converse: converseLogo,
  'New Balance': newBalanceLogo,
  'Under Armour': underArmourLogo,
  Vans: vansLogo,
};

// Nombre visible en español de cada color del enumerado `color_t` (solo para etiquetas de accesibilidad).
const COLOR_NAMES: Record<string, string> = {
  black: 'Negro',
  white: 'Blanco',
  gray: 'Gris',
  beige: 'Beige',
  tan: 'Tan',
  brown: 'Marrón',
  navy_blue: 'Azul marino',
  red: 'Rojo',
  burgundy: 'Burdeos',
  green: 'Verde',
  olive_green: 'Verde oliva',
  blue: 'Azul',
  light_blue: 'Azul claro',
  pink: 'Rosa',
  purple: 'Púrpura',
  yellow: 'Amarillo',
  orange: 'Naranja',
  cream: 'Crema',
  off_white: 'Blanco roto',
  gold: 'Oro',
  silver: 'Plata',
};

/**
 * Traduce un valor del enum `product_type` al español para mostrarlo en la UI.
 * El valor original del enum se conserva para el query param de `/search`.
 */
function translateProductType(type: string): string {
  switch (type) {
    case 'SHOELACE':
      return 'Cordones';
    case 'SHOE':
      return 'Calzado';
    case 'INSOLE':
      return 'Plantillas';
    case 'SOCK':
      return 'Medias';
    default:
      return type;
  }
}

/**
 * Barra de navegación principal.
 * Contiene el logo, botones de filtros (categorías, marcas, variantes),
 * buscador con overlay, iconos de carrito, favoritos, asistente y perfil.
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

  const handleOpenProfile = () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      router.push('/login');
      return;
    }
    onProfileToggle?.();
  };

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

  // Colores disponibles en la DB (colores individuales, no bicolores).
  const COLORES: string[] = filters.colors;

  // Grupos del panel de Categorías, con datos de la DB (categorías, usos y tipos de producto).
  const CATEGORIES_GROUPS = [
    {
      title: 'Categorías',
      param: 'category',
      items: filters.categories.map((c) => ({ label: c.name, value: c.name })),
    },
    {
      title: 'Usos',
      param: 'usage',
      items: filters.usages.map((u) => ({ label: u.name, value: u.name })),
    },
    {
      title: 'Tipos',
      param: 'type',
      items: filters.productTypes.map((pt) => ({
        label: translateProductType(pt),
        value: pt,
      })),
    },
  ];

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

  const handleOverlayClick = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    // Cierra solo si se hace click en el fondo oscuro, no dentro de la tarjeta
    if (event.target === event.currentTarget) setIsOpen(false);
  }, []);

  // Foco en el input al abrir el buscador + cerrar con Escape
  useEffect(() => {
    if (!isOpen && !isFilterOpen) return;
    if (isOpen) inputRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        closeFilter();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isFilterOpen, closeFilter]);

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
          <li>
            <span
              className={`icon icon--primary ${styles['icon--assistant']}`}
              data-testid='icon-assistant'
            ></span>
          </li>
          <li>
            <span
              className={`icon icon--primary ${styles['icon--favorites']}`}
              data-testid='icon-favorites'
            ></span>
          </li>
          <li>
            <span
              className={`icon icon--primary ${styles['icon--cart']}`}
              data-testid='icon-cart'
              onClick={() => router.push('/cart')}
            ></span>
          </li>
          <li>
            <button
              type='button'
              className={styles['header--icon-button']}
              onClick={handleOpenProfile}
              aria-label='Abrir perfil'
              aria-haspopup='dialog'
              data-testid='icon-profile'
            >
              <span className={`icon icon--primary ${styles['icon--profile']}`}></span>
            </button>
          </li>
        </ul>

        {isFilterMounted && (
          <div className={styles['filter--clip']}>
            <div
              id='filter-panel'
              className={`${styles['filter--modal']} ${
                filterState === 'closing' ? styles['filter--modal--closing'] : ''
              }`}
              data-testid='filter-modal'
              aria-busy={loading}
            >
              {filterType === 'marcas' ? (
                <div className={styles['filter--section--marcas']}>
                  {filters.brands.map((brand) => {
                    const brandLogo = BRAND_LOGOS[brand.name];
                    return (
                      <button
                        key={brand.id}
                        type='button'
                        className={styles['filter--item--brand']}
                        onClick={() => {
                          handleFilterSelect('brand', brand.name);
                        }}
                      >
                        {brandLogo ? (
                          <Image
                            src={brandLogo}
                            alt={`Logo ${brand.name}`}
                            width={28}
                            height={28}
                          />
                        ) : null}
                        <span className={styles['filter--brand-name']}>{brand.name}</span>
                      </button>
                    );
                  })}
                </div>
              ) : filterType === 'variantes' ? (
                <div className={styles['filter--section--variantes']}>
                  <div className={styles['filter--section']}>
                    <h3 className={styles['filter--title']}>Talle</h3>
                    <div className={styles['filter--grilla']}>
                      {filters.sizes.map((size) => (
                        <button
                          key={size}
                          type='button'
                          className={styles['filter--item--talle']}
                          onClick={() => {
                            handleFilterSelect('size', String(size));
                          }}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={styles['filter--divisor']} />
                  <div className={styles['filter--section']}>
                    <h3 className={styles['filter--title']}>Color</h3>
                    <div className={styles['filter--grilla']}>
                      {COLORES.map((color) => (
                        <button
                          key={color}
                          type='button'
                          className={styles['filter--item--color']}
                          onClick={() => {
                            handleFilterSelect('color', color);
                          }}
                          aria-label={COLOR_NAMES[color] ?? color}
                        >
                          <span
                            className={`${styles['filter--color-swatch']} ${colorStyles[`color--${color}`]}`}
                          ></span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                CATEGORIES_GROUPS.map((group) => (
                  <div key={group.title} className={styles['filter--section']}>
                    <h3 className={styles['filter--title']}>{group.title}</h3>
                    {group.items.map((item) => (
                      <button
                        key={item.value}
                        type='button'
                        className={styles['filter--item']}
                        onClick={() => handleFilterSelect(group.param, item.value)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </header>

      {isFilterOpen && (
        <div
          className={styles['filter--backdrop']}
          onClick={closeFilter}
          data-testid='filter-overlay'
        />
      )}

      {isOpen && (
        <div
          className={styles['search--overlay']}
          onClick={handleOverlayClick}
          data-testid='search-overlay'
        >
          <div
            className={styles['search--modal']}
            role='dialog'
            aria-modal='true'
            aria-labelledby='search-title'
            data-testid='header-search-container'
          >
            <h2 id='search-title' className={styles['search--label']}>
              Busca tu producto
            </h2>

            <SearchInput
              value={query}
              onChange={handleInputChange}
              onSubmit={handleSubmit}
              inputRef={inputRef}
            />

            {query.trim().length > 0 && (
              <div className={styles['search--dropdown']} data-testid='search-dropdown'>
                <p className={styles['search--dropdown__item']} onClick={() => goToSearch(query)}>
                  Buscar &quot;{query}&quot;
                </p>
                <p
                  className={styles['search--dropdown__item']}
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                >
                  Limpiar búsqueda
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

const HeaderWithRef = forwardRef(Header);
export default HeaderWithRef;

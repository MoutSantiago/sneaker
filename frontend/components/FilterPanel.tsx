'use client';

import Image from 'next/image';
import nikeLogo from '@/public/nike.svg';
import adidasLogo from '@/public/adidas.svg';
import reebokLogo from '@/public/reebok.svg';
import pumaLogo from '@/public/puma.svg';
import converseLogo from '@/public/converse.svg';
import newBalanceLogo from '@/public/new_balance.svg';
import underArmourLogo from '@/public/under_armour.svg';
import vansLogo from '@/public/vans.svg';
import { HeaderFilters } from '@/types';
import colorStyles from '@/components/products/Colors.module.css';
import styles from './Header.module.css';

export type FilterType = 'categorias' | 'marcas' | 'variantes' | null;

export interface FilterPanelProps {
  isOpen: boolean;
  isClosing: boolean;
  filterType: FilterType;
  filters: HeaderFilters;
  loading: boolean;
  onSelect: (param: string, value: string) => void;
  onClose: () => void;
}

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

export function FilterPanel({
  isOpen,
  isClosing,
  filterType,
  filters,
  loading,
  onSelect,
  onClose,
}: FilterPanelProps) {
  if (!isOpen) return null;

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

  return (
    <div className={styles['filter--clip']}>
      <div
        id='filter-panel'
        className={`${styles['filter--modal']} ${
          isClosing ? styles['filter--modal--closing'] : ''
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
                    onSelect('brand', brand.name);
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
                      onSelect('size', String(size));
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
                      onSelect('color', color);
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
                  onClick={() => onSelect(group.param, item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

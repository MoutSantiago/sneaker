import { ReactNode } from 'react';
import type { CatalogQuery, CatalogResponse } from './catalog';

/**
 * Props del componente ProductCard.
 * @interface ProductCardProps
 */
export interface ProductCardProps {
  id: number;
  model: string;
  description: string;
  price: number;
  image?: {
    width: number | null;
    height: number | null;
    url: string;
  };
  colors: string[];
  sale?: number;
  stock?: number;
  /** Si es true, muestra nombre y precio siempre y oculta descripción, colores y botón (catálogo). */
  alwaysShowInfo?: boolean;
}

/**
 * Props del componente SaleCard.
 * @interface SaleCardProps
 */
export interface SaleCardProps {
  id: number;
  title: string;
  percentage: number;
  description: string;
  image: string;
}

/**
 * Props del componente ComboCard.
 * @interface ComboCardProps
 */
export interface ComboCardProps {
  id: number;
  title: string;
  price: number;
  description: string;
  images: string[];
}

/**
 * Props del componente UsageCard.
 * @interface UsageCardProps
 */
export interface UsageCardProps {
  id: number;
  title: string;
  image?: {
    width: number | null;
    height: number | null;
    url: string;
  };
}

/**
 * Props del componente Title.
 * @interface TitleProps
 */
export interface TitleProps {
  title: string;
  subtitle?: string;
}

/**
 * Props del componente Carousel.
 * @interface CarouselProps
 */
export interface CarouselProps {
  children: ReactNode;
  gap?: number;
  showArrows?: boolean;
  className?: string;
}

/**
 * Props para el componente ButtonLink.
 */
export interface ButtonLinkProps {
  href: string;
  text: string;
}

/**
 * Props del componente ProductGrid.
 * @interface ProductGridProps
 */
export interface ProductGridProps {
  /** Primera página de productos, ya cargada en el servidor. */
  initial: CatalogResponse;
  /** Filtros y orden que se aplican al pedir más páginas. */
  query: CatalogQuery;
}

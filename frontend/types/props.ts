import { ReactNode } from 'react';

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
  color: string;
  sale?: number;
  stock?: number;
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
 * Props para el compoente Review
 */
export interface ReviewProps {
  name: string;
  text: string;
  date: Date;
  stars: number;
}

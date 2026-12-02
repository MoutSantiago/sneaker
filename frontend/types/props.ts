import { ReactNode } from 'react';

/**
 * Props del componente ProductCard.
 * @interface ProductCardProps
 */
export interface ProductCardProps {
  /** Identificador único del producto */
  id: number;
  /** Nombre del modelo del producto */
  model: string;
  /** Descripción del producto */
  description: string;
  /** Precio del producto en dólares */
  price: number;
  /** URL de la imagen del producto */
  image?: {
    width: number | null;
    height: number | null;
    url: string;
  };
  /** Opciones de color disponibles */
  colors: string[];
  /** Porcentaje de descuento opcional */
  sale?: number;
  /** Cantidad de stock opcional */
  stock?: number;
}

/**
 * Props del componente SaleCard.
 * @interface SaleCardProps
 */
export interface SaleCardProps {
  /** Identificador único de la oferta */
  id: number;
  /** Título de la oferta */
  title: string;
  /** Porcentaje de descuento */
  percentage: number;
  /** Descripción de la oferta */
  description: string;
  /** URL de la imagen de la oferta */
  image: string;
}

/**
 * Props del componente ComboCard.
 * @interface ComboCardProps
 */
export interface ComboCardProps {
  /** Identificador único del combo */
  id: number;
  /** Título del combo */
  title: string;
  /** Precio del combo en dólares */
  price: number;
  /** Descripción del combo */
  description: string;
  /** Array de URLs de imágenes del combo */
  images: string[];
}

/**
 * Props del componente UsageCard.
 * @interface UsageCardProps
 */
export interface UsageCardProps {
  /** Identificador único de la tarjeta de uso */
  id: number;
  /** Título de la tarjeta de uso */
  title: string;
  /** URL de la imagen de la tarjeta de uso */
  image: string;
}

/**
 * Props del componente Title.
 * @interface TitleProps
 */
export interface TitleProps {
  /** Texto del título principal */
  title: string;
  /** Texto del subtítulo opcional */
  subtitle?: string;
}

/**
 * Props del componente Carousel.
 * @interface CarouselProps
 */
export interface CarouselProps {
  /** Elementos hijos a mostrar en el carrusel */
  children: ReactNode;
  /** Espacio entre elementos del carrusel en píxeles */
  gap?: number;
  /** Si se deben mostrar las flechas de navegación */
  showArrows?: boolean;
  /** Nombres de clases CSS adicionales */
  className?: string;
}

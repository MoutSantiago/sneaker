import { ReactNode } from 'react';

export interface ProductCardProps {
  id: number;
  model: string;
  description: string;
  price: number;
  image: string;
  colors: string[];
  sale?: number;
  stock?: number;
}

export interface SaleCardProps {
  id: number;
  title: string;
  percentage: number;
  description: string;
  image: string;
}

export interface ComboCardProps {
  id: number;
  title: string;
  price: number;
  description: string;
  images: string[];
}

export interface UsageCardProps {
  id: number;
  title: string;
  image: string;
}

export interface TitleProps {
  title: string;
  subtitle?: string;
}

export interface CarouselProps {
  children: ReactNode;
  gap?: number;
  showArrows?: boolean;
  className?: string;
}

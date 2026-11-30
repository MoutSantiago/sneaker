export interface productCardProps {
  id: number;
  model: string;
  description: string;
  price: number;
  image: string;
  colors: string[];
  sale?: number;
  stock?: number;
}

export interface saleCardProps {
  id: number;
  title: string;
  percentage: number;
  description: string;
  image: string;
}

export interface comboCardProps {
  id: number;
  title: string;
  price: number;
  description: string;
  images: string[];
}

export interface usageCardProps {
  id: number;
  title: string;
  image: string;
}

export interface titleProps {
  title: string;
  subtitle?: string;
}

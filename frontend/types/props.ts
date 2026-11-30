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

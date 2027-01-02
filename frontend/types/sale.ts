/** Criterio por el que una regla aplica una promoción. */
export type SaleType = 'CATEGORY' | 'BRAND' | 'TAG' | 'USAGE';

/** Regla de una promoción: solo el id que corresponde a su `type` tiene valor. */
export interface SaleRule {
  id: number;
  type: SaleType;
  brand_id: number | null;
  usage_id: number | null;
  category_id: number | null;
  tag_id: number | null;
}

/** Promoción tal como la devuelve GET /sale. */
export interface Sale {
  id: number;
  title: string;
  description: string;
  /** Porcentaje de descuento (0 a 100). */
  discount_percentage: number;
  /** Inicio de la vigencia, como texto ISO 8601. */
  start_date: string;
  /** Fin de la vigencia, como texto ISO 8601. */
  end_date: string;
  rules: SaleRule[];
}

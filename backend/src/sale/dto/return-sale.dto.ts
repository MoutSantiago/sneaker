import { sale_type } from '../../generated/prisma/enums';

export class SaleRuleResponseDto {
  id: number;
  type: sale_type;
  brand_id: number | null;
  usage_id: number | null;
  category_id: number | null;
  tag_id: number | null;
}

/**
 * DTO de respuesta de una promoción.
 */
export class ReturnSaleDto {
  id: number;
  title: string;
  description: string;
  discount_percentage: number;
  start_date: Date;
  end_date: Date;
  rules: SaleRuleResponseDto[];
}

import {
  IsArray,
  IsDate,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { sale_type } from '../../generated/prisma/enums';

class SaleRuleDto {
  @IsEnum(sale_type)
  type: sale_type;

  @IsOptional()
  @IsInt()
  brand_id?: number;

  @IsOptional()
  @IsInt()
  usage_id?: number;

  @IsOptional()
  @IsInt()
  category_id?: number;

  @IsOptional()
  @IsInt()
  tag_id?: number;
}

/**
 * DTO para crear una nueva promoción (POST /sale/add).
 */
export class CreateSaleDto {
  @IsNotEmpty()
  title: string;

  @IsNotEmpty()
  description: string;

  @IsInt()
  @Min(0)
  @Max(100)
  discount_percentage: number;

  @IsDate()
  @Type(() => Date)
  @IsOptional()
  start_date?: Date;

  @IsDate()
  @Type(() => Date)
  end_date: Date;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaleRuleDto)
  rules: SaleRuleDto[];
}

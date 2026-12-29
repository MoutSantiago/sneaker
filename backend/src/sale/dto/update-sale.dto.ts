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
 * DTO para modificar una promoción existente (PATCH /sale/modify/:id).
 * Todos los campos son opcionales; solo se actualizan los que se envían.
 */
export class UpdateSaleDto {
  @IsOptional()
  @IsNotEmpty()
  title?: string;

  @IsOptional()
  @IsNotEmpty()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  discount_percentage?: number;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  start_date?: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  end_date?: Date;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SaleRuleDto)
  rules?: SaleRuleDto[];
}

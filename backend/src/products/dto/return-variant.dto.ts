import { IsArray, IsNotEmpty, ValidateNested, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { product_variant } from '../../generated/prisma/client';
import { PaginationDto } from './return-product.dto';

type ProductVariant = product_variant & {
  imageUrl?: string;
  image?:
    | {
        width: number | null;
        height: number | null;
        url: string;
      }
    | undefined;
  colors?: string[];
};

/**
 * DTO con los datos de las variantes de los productos retornados al cliente.
 */
export class ReturnVariantsDto {
  @IsArray()
  @IsNotEmpty()
  data: ProductVariant[];

  @IsArray()
  colors: string[];

  @ValidateNested()
  @Type(() => PaginationDto)
  pagination: PaginationDto;
}

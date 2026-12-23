import { IsArray, IsNotEmpty, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { product_variant } from '../../generated/prisma/client';
import { PaginationDto } from './return-product.dto';

export type ProductVariant = product_variant & {
  image?:
    | {
        width: number | null;
        height: number | null;
        url: string;
      }
    | undefined;
  colors?: string[];
  /** Indica si la variante está en el carrito propio del usuario autenticado */
  inCart?: boolean;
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

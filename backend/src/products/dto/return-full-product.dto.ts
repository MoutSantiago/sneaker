import { product_variant } from '../../generated/prisma/client';
import { color_t, product_type } from '../../generated/prisma/enums';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';

type Variant = product_variant & {
  image?:
    | {
        width: number | null;
        height: number | null;
        url: string;
      }
    | undefined;
  /** Indica si la variante está en el carrito propio del usuario autenticado */
  inCart?: boolean;
};

/**
 * DTO con los datos completos de un producto retornados al cliente.
 */
export class ReturnFullPorductDto {
  @IsInt()
  @IsPositive()
  id: number;

  @IsString()
  @IsNotEmpty()
  model: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsNumber()
  @IsPositive()
  price: number;

  @IsString()
  @IsNotEmpty()
  type: product_type;

  @IsString()
  @IsNotEmpty()
  material: string;

  @IsString()
  @IsNotEmpty()
  brand: string;

  @IsArray()
  @IsNotEmpty()
  usages: string[];

  @IsArray()
  @IsNotEmpty()
  variants: Variant[];

  @IsArray()
  @IsNotEmpty()
  colors: color_t[];

  @IsArray()
  @IsNotEmpty()
  sizes: number[];

  @IsArray()
  tags: string[];

  @IsArray()
  categories: string[];

  /** Precio con descuento aplicado si hay una promoción vigente */
  @IsNumber()
  @IsOptional()
  sale_price?: number;

  /** Porcentaje de descuento de la promoción vigente */
  @IsNumber()
  @IsOptional()
  sale_percentage?: number;
}

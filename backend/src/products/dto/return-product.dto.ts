import { IsArray, IsInt, IsNotEmpty, IsPositive, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { product } from '../../generated/prisma/client';

/**
 * DTO con los datos de paginación.
 */
export class PaginationDto {
  @IsInt()
  @IsPositive()
  total: number;

  @IsInt()
  @IsPositive()
  page: number;

  @IsInt()
  @IsPositive()
  limit: number;

  @IsInt()
  @IsPositive()
  totalPages: number;
}

/**
 * Imagen pública asociada a un producto.
 */
export interface ProductImage {
  width: number | null;
  height: number | null;
  url: string;
}

/**
 * Producto tal como lo consume la grilla del catálogo: los datos de la tabla
 * `product` más su imagen representativa, el color de esa imagen y los colores
 * en que se vende. Los tres campos extra solo vienen en `GET /products`.
 */
export type CatalogProduct = product & {
  image?: ProductImage;
  /** Color de la variante cuya imagen se muestra; no hay si el producto no tiene variantes visibles. */
  color?: string;
  /** Colores de las variantes visibles, sin repetir y por prioridad. */
  colors?: string[];
  /** ID de la variante representativa a agregar al carrito. */
  variantId?: number;
  /** Talle de la variante representativa cuya imagen se muestra. */
  size?: number;
  /** Indica si la variante ya está en el carrito del usuario autenticado. */
  inCart?: boolean;
  /** Precio con descuento aplicado si hay una promoción vigente */
  sale_price?: number;
  /** Porcentaje de descuento de la promoción vigente */
  sale_percentage?: number;
};

/**
 * DTO con los datos de los productos retornados al cliente.
 */
export class ReturnProductsDto {
  @IsArray()
  @IsNotEmpty()
  data: CatalogProduct[];

  @ValidateNested()
  @Type(() => PaginationDto)
  pagination: PaginationDto;
}

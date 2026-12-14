import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsNumber, IsPositive, ValidateNested } from 'class-validator';
import { ProductVariant } from '../../products/dto/return-variant.dto';

type CartItem = ProductVariant & {
  quantity: number;
  unit_price: number;
};

/**
 * Representa un carrito de compras con sus productos, identificador
 * y el precio total calculado.
 */
export class ReturnCart {
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  items: CartItem[];

  @IsNumber()
  @IsPositive()
  id: number;

  @IsNumber()
  @IsPositive()
  total_price: number;
}

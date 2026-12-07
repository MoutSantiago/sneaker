import { IsArray, IsInt, IsNotEmpty, IsPositive, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * Ítem genérico de filtro del header (marca / categoría / uso).
 */
class HeaderFilterItemDto {
  @IsPositive()
  @IsInt()
  id: number;

  @IsString()
  @IsNotEmpty()
  name: string;
}

/**
 * DTO único con todas las opciones de filtro del header,
 * obtenidas de una sola consulta a la base de datos.
 */
export class ReturnHeaderFiltersDto {
  @IsArray()
  @ValidateNested()
  @Type(() => HeaderFilterItemDto)
  categories: HeaderFilterItemDto[];

  @IsArray()
  @IsString()
  productTypes: string[];

  @IsArray()
  @ValidateNested()
  @Type(() => HeaderFilterItemDto)
  brands: HeaderFilterItemDto[];

  @IsArray()
  @IsInt()
  @IsPositive()
  sizes: number[];

  @IsArray()
  @IsString()
  colors: string[];

  @IsArray()
  @ValidateNested()
  @Type(() => HeaderFilterItemDto)
  usages: HeaderFilterItemDto[];
}

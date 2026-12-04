import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

/**
 * DTO con una opción de filtro y la cantidad de productos que la cumplen.
 */
export class FilterOptionDto {
  @IsString()
  value: string;

  @IsInt()
  @Min(0)
  count: number;
}

/**
 * DTO con los límites de un filtro de rango.
 * Son null cuando no hay datos para calcularlos.
 */
export class RangeBoundsDto {
  @IsOptional()
  @IsNumber()
  min: number | null;

  @IsOptional()
  @IsNumber()
  max: number | null;
}

/**
 * DTO con las opciones del panel de filtros del catálogo.
 *
 * Cada grupo cuenta los productos que cumplen las demás selecciones activas,
 * sin tener en cuenta la selección del propio grupo.
 */
export class ReturnFiltersDto {
  @IsInt()
  @Min(0)
  total: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FilterOptionDto)
  types: FilterOptionDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FilterOptionDto)
  categories: FilterOptionDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FilterOptionDto)
  brands: FilterOptionDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FilterOptionDto)
  colors: FilterOptionDto[];

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FilterOptionDto)
  usages: FilterOptionDto[];

  @ValidateNested()
  @Type(() => RangeBoundsDto)
  price: RangeBoundsDto;

  @ValidateNested()
  @Type(() => RangeBoundsDto)
  size: RangeBoundsDto;
}

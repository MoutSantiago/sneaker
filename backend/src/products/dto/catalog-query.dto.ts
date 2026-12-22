import { applyDecorators } from '@nestjs/common';
import { Transform, Type } from 'class-transformer';
import { IsArray, IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';

/** Tipos de producto válidos para filtrar el catálogo. */
export const PRODUCT_TYPES = ['SHOELACE', 'SHOE', 'INSOLE', 'SOCK'] as const;

/**
 * Convierte el valor de un query param en una lista de textos.
 *
 * Acepta una lista separada por comas ("a,b") y también el parámetro repetido
 * (?x=a&x=b). Recorta espacios y descarta los elementos vacíos. Si el valor no
 * es texto ni lista de textos lo devuelve sin tocar, para que la validación lo rechace.
 *
 * @param value - Valor tal como llegó en la URL.
 * @returns Lista de textos limpios, o el valor original si no se pudo convertir.
 */
function toList(value: unknown): unknown {
  const parts: unknown[] = Array.isArray(value) ? value : [value];

  if (!parts.every((part): part is string => typeof part === 'string')) {
    return value;
  }

  return parts
    .flatMap((part) => part.split(','))
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Decorador para los query params que reciben una lista de textos.
 * Agrupa: opcional, conversión a lista y validación de cada elemento.
 */
function ListParam() {
  return applyDecorators(
    IsOptional(),
    Transform(({ value }) => toList(value)),
    IsArray(),
    IsString({ each: true }),
  );
}

/**
 * DTO con los query params del listado del catálogo (GET /products).
 *
 * Los filtros de texto aceptan varios valores separados por coma.
 */
export class CatalogQueryDto {
  /**
   * Texto a buscar en el modelo, la marca, la descripción, las categorías,
   * las etiquetas y los usos del producto.
   * Se recortan los espacios de los extremos; si queda vacío no filtra.
   */
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  q?: string;
  @ListParam()
  brand?: string[];

  @ListParam()
  @IsIn(PRODUCT_TYPES, { each: true })
  type?: (typeof PRODUCT_TYPES)[number][];

  @ListParam()
  color?: string[];

  @ListParam()
  usage?: string[];

  @ListParam()
  category?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minSize?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxSize?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxPrice?: number;

  @IsOptional()
  @IsIn(['model', 'price'])
  sortBy?: string;

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 10;
}
